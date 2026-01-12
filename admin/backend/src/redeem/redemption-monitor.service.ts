import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { TokenBurnService } from 'src/blockchain-config/token-burn.service';
import { ethers } from 'ethers';
import { Prisma } from '@prisma/client/client';

// ERC-20 Transfer event ABI (minimal ABI for event queries)
const ERC20_TRANSFER_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
] as const;

/**
 * Redemption Monitor Service
 *
 * This service uses a cron-based approach to monitor AWAITING_SGHS redemptions
 * by directly querying the blockchain for each pending redemption.
 *
 * Benefits over event listeners:
 * - More reliable (no filter expiration issues)
 * - Works even if service restarts
 * - Can verify specific transactions
 * - Handles missed events gracefully
 */
@Injectable()
export class RedemptionMonitorService {
  private readonly logger = new Logger(RedemptionMonitorService.name);
  private readonly MAX_BLOCKS_TO_CHECK = 20000; // Maximum blocks to check (increased to catch older transactions)
  private readonly MAX_BLOCK_RANGE_PER_QUERY = 50; // Very small chunks to avoid rate limits (reduced from 100)
  private readonly PROCESSING_REDEMPTIONS = new Set<string>(); // Track in-progress checks
  private readonly RATE_LIMIT_DELAY_MS = 8000; // 8 second delay between queries (increased further)
  private readonly RATE_LIMITED_REDEMPTIONS = new Map<string, number>(); // Track rate-limited redemptions with timestamp
  private readonly RATE_LIMIT_COOLDOWN_MS = 180000; // Skip rate-limited redemptions for 3 minutes (increased)

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly tokenBurnService: TokenBurnService,
  ) { }

  /**
   * Main cron job: Check all AWAITING_SGHS redemptions every 30 seconds
   */
  @Cron('*/30 * * * * *') // Every 30 seconds
  async checkPendingRedemptions() {
    try {
      const pendingRedemptions = await this.prisma.redeemTransaction.findMany({
        where: {
          status: 'AWAITING_SGHS',
          // Only check redemptions created in the last 7 days to avoid checking old ones
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        include: {
          wallet: {
            select: {
              address: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
            },
          },
        },
        take: 50, // Process 50 at a time to avoid overload
      });

      if (pendingRedemptions.length === 0) {
        return;
      }

      this.logger.log(
        `Checking ${pendingRedemptions.length} AWAITING_SGHS redemptions`,
      );

      // Process sequentially with delays to avoid rate limits
      // Process one at a time with a small delay between each
      for (const redemption of pendingRedemptions) {
        await this.checkSingleRedemption(redemption);
        // Add delay between checks to avoid rate limits
        await new Promise((resolve) =>
          setTimeout(resolve, this.RATE_LIMIT_DELAY_MS),
        );
      }
    } catch (error: unknown) {
      // Handle case where table doesn't exist yet (migrations not run)
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error.code === 'P2021' ||
          (typeof error === 'object' &&
            'message' in error &&
            typeof error.message === 'string' &&
            error.message.includes('does not exist')))
      ) {
        this.logger.warn(
          'RedeemTransaction table does not exist. Please run database migrations: npx prisma migrate deploy',
        );
        return;
      }
      this.logger.error('Error in checkPendingRedemptions cron job:', error);
    }
  }

  /**
   * Query events with retry logic and chunking for large block ranges
   * Splits large ranges into smaller chunks to avoid rate limits
   */
  private async queryEventsWithRetry(
    contract: ethers.Contract,
    filter: ethers.ContractEventName | ethers.EventFilter,
    fromBlock: number,
    toBlock: number,
    redemptionId: string,
    maxRetries: number = 3,
  ): Promise<ethers.Log[]> {
    const blockRange = toBlock - fromBlock;

    // If range is small enough, query directly
    if (blockRange <= this.MAX_BLOCK_RANGE_PER_QUERY) {
      return this.queryEventsWithRetryHelper(
        contract,
        filter,
        fromBlock,
        toBlock,
        redemptionId,
        maxRetries,
      );
    }

    // Split into chunks
    const chunks: Array<{ from: number; to: number }> = [];
    for (
      let start = fromBlock;
      start <= toBlock;
      start += this.MAX_BLOCK_RANGE_PER_QUERY
    ) {
      const end = Math.min(start + this.MAX_BLOCK_RANGE_PER_QUERY - 1, toBlock);
      chunks.push({ from: start, to: end });
    }

    this.logger.debug(
      `Splitting query for redemption ${redemptionId} into ${chunks.length} chunks (${blockRange} blocks total)`,
    );

    // Query chunks sequentially with delays
    const allEvents: ethers.Log[] = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      try {
        const events = await this.queryEventsWithRetryHelper(
          contract,
          filter,
          chunk.from,
          chunk.to,
          redemptionId,
          maxRetries,
        );
        allEvents.push(...events);

        // Add delay between chunks (except for the last one)
        if (i < chunks.length - 1) {
          await new Promise((resolve) =>
            setTimeout(resolve, this.RATE_LIMIT_DELAY_MS),
          );
        }
      } catch (error) {
        this.logger.warn(
          `Failed to query chunk ${i + 1}/${chunks.length} for redemption ${redemptionId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
        // Continue with other chunks even if one fails
      }
    }

    return allEvents;
  }

  /**
   * Helper method to query events with retry logic and exponential backoff
   */
  private async queryEventsWithRetryHelper(
    contract: ethers.Contract,
    filter: ethers.ContractEventName | ethers.EventFilter,
    fromBlock: number,
    toBlock: number,
    redemptionId: string,
    maxRetries: number = 3,
  ): Promise<ethers.Log[]> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const events = await contract.queryFilter(
          filter as ethers.ContractEventName,
          fromBlock,
          toBlock,
        );
        return events;
      } catch (error: any) {
        lastError = error;

        // Check if it's a rate limit error
        const isRateLimit =
          error?.code === 'BAD_DATA' ||
          error?.code === -32005 ||
          error?.message?.includes('rate limit') ||
          error?.value?.[0]?.error?.code === -32005;

        if (isRateLimit) {
          if (attempt < maxRetries - 1) {
            // Exponential backoff: 10s, 20s, 40s (even longer delays)
            const delayMs = Math.pow(2, attempt + 1) * 5000;
            this.logger.warn(
              `Rate limit hit for redemption ${redemptionId} (attempt ${attempt + 1}/${maxRetries}). Retrying in ${delayMs / 1000}s...`,
            );
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            continue;
          } else {
            // All retries exhausted - mark for cooldown and throw
            this.RATE_LIMITED_REDEMPTIONS.set(redemptionId, Date.now());
            this.logger.warn(
              `Rate limit exhausted for redemption ${redemptionId} after ${maxRetries} attempts. Will skip for ${this.RATE_LIMIT_COOLDOWN_MS / 1000}s and retry in next cycle.`,
            );
            const rateLimitError = new Error(
              `Rate limit exceeded for redemption ${redemptionId}. Will retry in next cycle.`,
            ) as Error & { isRateLimit: boolean };
            rateLimitError.isRateLimit = true;
            throw rateLimitError;
          }
        }

        // If not a rate limit error or out of retries, throw
        throw error;
      }
    }

    // If we exhausted all retries, throw the last error
    throw lastError || new Error('Failed to query events after retries');
  }

  /**
   * Check a single redemption to see if user sent sGHS to burn wallet
   */
  private async checkSingleRedemption(
    redemption: Prisma.RedeemTransactionGetPayload<{
      include: {
        wallet: { select: { address: true } };
        user: { select: { id: true; email: true } };
      };
    }>,
  ) {
    const redemptionId = redemption.id;

    // Prevent duplicate processing
    if (this.PROCESSING_REDEMPTIONS.has(redemptionId)) {
      return;
    }

    this.PROCESSING_REDEMPTIONS.add(redemptionId);

    try {
      const chainId = redemption.chainId;
      const expectedAmount = redemption.cryptoAmount.toNumber();
      const userWalletAddress = redemption.wallet.address.toLowerCase();

      // Get burn wallet address for this chain (from database, not in-memory)
      const burnWalletAddress =
        await this.tokenBurnService.getBurnWalletAddress(chainId);
      if (!burnWalletAddress) {
        this.logger.warn(
          `No active burn wallet found for chain ${chainId}, skipping redemption ${redemptionId}. Please configure a burn wallet for this chain.`,
        );
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
        return;
      }

      const burnWalletAddressLower = burnWalletAddress.toLowerCase();

      // Validate that burn wallet and user wallet are different
      if (userWalletAddress === burnWalletAddressLower) {
        this.logger.error(
          `❌ CRITICAL: Burn wallet address (${burnWalletAddressLower}) is the same as user wallet address (${userWalletAddress}) for redemption ${redemptionId} on chain ${chainId}. This is a configuration error!`,
        );
        this.logger.error(
          `   Please check the burn wallet configuration for chain ${chainId}. The burn wallet should be a different address from user wallets.`,
        );
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
        return;
      }

      // Get provider from chain config
      const chain = this.chainConfigService.getChain(chainId);
      if (!chain) {
        this.logger.warn(
          `Chain ${chainId} not found, skipping redemption ${redemptionId}`,
        );
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
        return;
      }

      // For BSC testnet (chain 97), use alternative RPC URLs if available to avoid rate limits
      let rpcUrl = chain.rpcUrl;
      if (chainId === '97' && chain.rpcUrls && chain.rpcUrls.length > 0) {
        // Try to use an alternative RPC URL for BSC testnet if available
        const alternativeRpc = chain.rpcUrls.find(url => url !== chain.rpcUrl) || chain.rpcUrl;
        if (alternativeRpc !== chain.rpcUrl) {
          this.logger.log(`Using alternative RPC URL for BSC testnet: ${alternativeRpc}`);
          rpcUrl = alternativeRpc;
        }
      }

      this.logger.log(
        `🔗 Creating provider for chain ${chainId} (${chain.name}) using RPC: ${rpcUrl}`,
      );

      let provider = new ethers.JsonRpcProvider(rpcUrl, {
        name: chain.name,
        chainId: parseInt(chainId, 10),
      }, {
        staticNetwork: true, // Prevent automatic network detection spam
      });

      // Get contract - try from TokenBurnService first, otherwise create read-only instance
      let contract = this.tokenBurnService.getSGHSContract(chainId);
      if (!contract) {
        // Contract not initialized (e.g., missing private key), create read-only instance for monitoring
        const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
        if (!sghsConfig?.contractAddress) {
          this.logger.warn(
            `No sGHS contract address configured for chain ${chainId}, skipping redemption ${redemptionId}`,
          );
          this.PROCESSING_REDEMPTIONS.delete(redemptionId);
          return;
        }

        // Create read-only contract instance for event queries
        contract = new ethers.Contract(
          sghsConfig.contractAddress,
          ERC20_TRANSFER_ABI,
          provider,
        );
        this.logger.debug(
          `Created read-only contract instance for chain ${chainId} at ${sghsConfig.contractAddress}`,
        );
      }

      // Get current block number with retry logic for BSC
      let currentBlock: number;
      try {
        currentBlock = await provider.getBlockNumber();
        this.logger.debug(
          `Current block for chain ${chainId}: ${currentBlock}`,
        );
      } catch (error: any) {
        this.logger.error(
          `Failed to get current block number for chain ${chainId} using RPC ${rpcUrl}:`,
          error?.message || error,
        );
        
        // For BSC testnet, try alternative RPC if available
        if (chainId === '97' && chain.rpcUrls && chain.rpcUrls.length > 1) {
          const alternativeRpc = chain.rpcUrls.find(url => url !== rpcUrl);
          if (alternativeRpc) {
            this.logger.log(
              `Retrying with alternative RPC for BSC testnet: ${alternativeRpc}`,
            );
            provider = new ethers.JsonRpcProvider(alternativeRpc, {
              name: chain.name,
              chainId: parseInt(chainId, 10),
            }, {
              staticNetwork: true, // Prevent automatic network detection spam
            });
            // Update contract with new provider
            if (contract) {
              contract = new ethers.Contract(
                contract.target as string,
                ERC20_TRANSFER_ABI,
                provider,
              );
            }
            try {
              currentBlock = await provider.getBlockNumber();
              rpcUrl = alternativeRpc; // Update rpcUrl for logging
              this.logger.log(
                `Successfully connected to alternative RPC. Current block: ${currentBlock}`,
              );
            } catch (altError) {
              this.logger.error(
                `Alternative RPC also failed for chain ${chainId}:`,
                altError,
              );
              this.PROCESSING_REDEMPTIONS.delete(redemptionId);
              return;
            }
          } else {
            this.PROCESSING_REDEMPTIONS.delete(redemptionId);
            return;
          }
        } else {
          this.PROCESSING_REDEMPTIONS.delete(redemptionId);
          return;
        }
      }

      // Calculate block range to check
      // Check from redemption creation time (with buffer) or last MAX_BLOCKS_TO_CHECK blocks
      const redemptionAgeMs = Date.now() - redemption.createdAt.getTime();
      const redemptionAgeMinutes = redemptionAgeMs / (60 * 1000);

      // Estimate blocks per minute (varies by chain)
      // Base Sepolia: ~2 seconds per block = ~30 blocks/min
      // Base Mainnet: ~2 seconds per block = ~30 blocks/min
      // BSC: ~3 seconds per block = ~20 blocks/min
      // Ethereum: ~12 seconds per block = ~5 blocks/min
      // Use chain-specific estimates, default to conservative 5 blocks/min
      let blocksPerMinute = 5; // Conservative default
      if (chainId === '84532' || chainId === '8453') {
        // Base Sepolia or Base Mainnet
        blocksPerMinute = 30;
      } else if (chainId === '56' || chainId === '97') {
        // BSC Mainnet or Testnet
        blocksPerMinute = 20;
      } else if (chainId === '1' || chainId === '11155111') {
        // Ethereum Mainnet or Sepolia
        blocksPerMinute = 5;
      }

      const redemptionAgeBlocks = Math.floor(
        redemptionAgeMinutes * blocksPerMinute,
      );

      // Calculate block range to check
      // Most transactions happen shortly after redemption creation, but some users send before
      // Strategy: Check from (redemption creation - small buffer) to current block
      // For recent redemptions (< 2 hours): small buffer (10 min)
      // For older redemptions (> 2 hours): larger buffer (up to 2 hours before creation)
      const isRecentRedemption = redemptionAgeMinutes < 120; // Less than 2 hours old
      const bufferBeforeCreation = isRecentRedemption
        ? 10 * blocksPerMinute // 10 minutes buffer for recent redemptions
        : Math.min(120 * blocksPerMinute, redemptionAgeBlocks); // Up to 2 hours for older ones
      const bufferAfterCreation = 10 * blocksPerMinute; // 10 minutes after (for delayed transactions)

      // Calculate the estimated block when redemption was created
      const estimatedRedemptionBlock = currentBlock - redemptionAgeBlocks;

      // Start checking from (redemption creation - buffer) to current block
      const fromBlock = Math.max(
        0,
        estimatedRedemptionBlock - bufferBeforeCreation,
      );
      const blocksToCheck = Math.min(
        this.MAX_BLOCKS_TO_CHECK,
        currentBlock - fromBlock,
      );

      this.logger.log(
        `📋 Block range calculation: redemptionAge=${redemptionAgeMinutes.toFixed(1)}m (~${redemptionAgeBlocks} blocks), estimatedRedemptionBlock=${estimatedRedemptionBlock}, bufferBefore=${(bufferBeforeCreation / blocksPerMinute).toFixed(1)}m (~${bufferBeforeCreation} blocks), checking blocks ${fromBlock}-${currentBlock} (${blocksToCheck} blocks)`,
      );

      this.logger.log(
        `🔍 Redemption ${redemptionId}: Created ${redemptionAgeMinutes.toFixed(1)} minutes ago (~${redemptionAgeBlocks} blocks), checking blocks ${fromBlock}-${currentBlock} (${blocksToCheck} blocks). Looking for transfer from ${userWalletAddress} to ${burnWalletAddressLower}`,
      );

      // Query Transfer events from user wallet to burn wallet
      const filter = contract.filters.Transfer(
        userWalletAddress,
        burnWalletAddressLower,
      );

      this.logger.log(
        `🔍 Checking redemption ${redemptionId}: Looking for Transfer from ${userWalletAddress} to ${burnWalletAddress} on chain ${chainId} (blocks ${fromBlock}-${currentBlock}), expected amount: ${expectedAmount} sGHS`,
      );

      // Query events with retry logic and chunking for large ranges
      const events = await this.queryEventsWithRetry(
        contract,
        filter,
        fromBlock,
        currentBlock,
        redemptionId,
      );

      this.logger.log(
        `📊 Found ${events.length} Transfer event(s) to burn wallet ${burnWalletAddress} on chain ${chainId}`,
      );

      // Log all events for debugging
      if (Array.isArray(events) && events.length > 0) {
        events.forEach((event, index) => {
          if (
            'args' in event &&
            event.args &&
            Array.isArray(event.args) &&
            event.args.length >= 3
          ) {
            const from = event.args[0]?.toString().toLowerCase();
            const to = event.args[1]?.toString().toLowerCase();
            const value = event.args[2];
            const amount = parseFloat(ethers.formatUnits(value, 2));
            this.logger.debug(
              `  Event ${index + 1}: from=${from}, to=${to}, amount=${amount} sGHS, txHash=${event.transactionHash}`,
            );
          }
        });
      }

      // Find matching event (amount should match within tolerance)
      const tolerance = 0.01; // 1 cent tolerance for rounding
      const matchingEvent = Array.isArray(events)
        ? events.find((event): event is ethers.EventLog => {
          // Type guard: check if it's an EventLog (has args property)
          if (
            !('args' in event) ||
            !event.args ||
            !Array.isArray(event.args) ||
            event.args.length < 3
          ) {
            return false;
          }

          const from = event.args[0]?.toString().toLowerCase();
          const to = event.args[1]?.toString().toLowerCase();
          const value = event.args[2];

          // Normalize addresses for comparison
          const normalizedFrom = from?.toLowerCase();
          const normalizedTo = to?.toLowerCase();

          if (
            normalizedFrom !== userWalletAddress ||
            normalizedTo !== burnWalletAddressLower
          ) {
            this.logger.debug(
              `  Address mismatch: from=${normalizedFrom} (expected ${userWalletAddress}), to=${normalizedTo} (expected ${burnWalletAddressLower})`,
            );
            return false;
          }

          // Convert value to number (assuming 2 decimals for sGHS)
          const amount = parseFloat(ethers.formatUnits(value, 2));
          const amountDiff = Math.abs(amount - expectedAmount);

          if (amountDiff > tolerance) {
            this.logger.debug(
              `  Amount mismatch: ${amount} sGHS (expected ${expectedAmount} sGHS, diff: ${amountDiff})`,
            );
            return false;
          }

          return true;
        })
        : undefined;

      if (matchingEvent) {
        // Found matching transaction!
        const txHash = matchingEvent.transactionHash;
        const blockNumber = matchingEvent.blockNumber;

        this.logger.log(
          `✅ Found matching transaction for redemption ${redemptionId}: ${txHash} at block ${blockNumber}`,
        );

        // Update redemption to PENDING
        await this.updateRedemptionToPending(
          redemptionId,
          txHash,
          blockNumber,
          redemption.user.id,
        );

        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
      } else {
        // No matching transaction found yet
        if (events.length > 0) {
          this.logger.warn(
            `⚠️ Found ${events.length} transfer(s) to burn wallet but none matched redemption ${redemptionId}. Expected: from=${userWalletAddress}, amount=${expectedAmount} sGHS`,
          );
        } else {
          this.logger.debug(
            `No transfer events found for redemption ${redemptionId} in blocks ${fromBlock}-${currentBlock}`,
          );
        }

        // Check if redemption is too old (more than 24 hours)
        const hoursSinceCreation =
          (Date.now() - redemption.createdAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceCreation > 24) {
          this.logger.warn(
            `Redemption ${redemptionId} has been AWAITING_SGHS for ${hoursSinceCreation.toFixed(1)} hours. User may not have sent tokens.`,
          );
        }

        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
      }
    } catch (error: any) {
      // Don't log rate limit errors as errors - they're expected and handled
      const isRateLimit =
        error?.code === 'BAD_DATA' ||
        error?.code === -32005 ||
        error?.message?.includes('rate limit') ||
        error?.message?.includes('Rate limit exceeded') ||
        error?.value?.[0]?.error?.code === -32005;

      if (isRateLimit) {
        // Already handled in queryEventsWithRetry - just clean up
        this.logger.debug(
          `Rate limit encountered for redemption ${redemptionId}. Will retry in next cycle.`,
        );
      } else {
        this.logger.error(`Error checking redemption ${redemptionId}:`, error);
      }
      this.PROCESSING_REDEMPTIONS.delete(redemptionId);
    }
  }

  /**
   * Update redemption from AWAITING_SGHS to PENDING
   */
  private async updateRedemptionToPending(
    redemptionId: string,
    txHash: string,
    blockNumber: number,
    userId: string,
  ) {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Get redemption with current status
        const redemption = await tx.redeemTransaction.findUnique({
          where: { id: redemptionId },
        });

        if (!redemption) {
          throw new Error(`Redemption ${redemptionId} not found`);
        }

        // Double-check status hasn't changed
        if (redemption.status !== 'AWAITING_SGHS') {
          this.logger.warn(
            `Redemption ${redemptionId} status is ${redemption.status}, not AWAITING_SGHS. Skipping update.`,
          );
          return;
        }

        // Check if this transaction hash was already processed
        const existing = await tx.redeemTransaction.findFirst({
          where: { userTxHash: txHash },
        });

        if (existing && existing.id !== redemptionId) {
          this.logger.warn(
            `Transaction ${txHash} already processed in redemption ${existing.id}`,
          );
          return;
        }

        // Update redemption status
        await tx.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            status: 'PENDING',
            userTxHash: txHash,
            userTxBlockNumber: blockNumber,
            receivedAt: new Date(),
            userTxConfirmedAt: new Date(),
            metadata: {
              ...((redemption.metadata as any) || {}),
              detectedAt: new Date().toISOString(),
              detectionMethod: 'cron-polling',
            },
          },
        });

        // Update token balances
        const amount = redemption.cryptoAmount.toNumber();
        const chainId = redemption.chainId;

        // Update aggregate TokenBalance
        let tokenBalance = await tx.tokenBalance.findUnique({
          where: { userId: redemption.userId },
        });

        if (!tokenBalance) {
          tokenBalance = await tx.tokenBalance.create({
            data: {
              userId: redemption.userId,
              platformMinted: 0,
              platformBurned: 0,
              netPlatformBalance: 0,
            },
          });
        }

        await tx.tokenBalance.update({
          where: { userId: redemption.userId },
          data: {
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // Update per-chain TokenBalancePerChain
        let perChainBalance = await tx.tokenBalancePerChain.findUnique({
          where: {
            userId_chainId: {
              userId: redemption.userId,
              chainId,
            },
          },
        });

        if (!perChainBalance) {
          perChainBalance = await tx.tokenBalancePerChain.create({
            data: {
              userId: redemption.userId,
              chainId,
              tokenBalanceId: tokenBalance.id,
              platformMinted: 0,
              platformBurned: 0,
              netPlatformBalance: 0,
              balanceVersion: 0,
            },
          });
        }

        await tx.tokenBalancePerChain.update({
          where: {
            userId_chainId: {
              userId: redemption.userId,
              chainId,
            },
          },
          data: {
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // Create TokenLedgerEntry
        const balanceBefore = tokenBalance.netPlatformBalance.toNumber();
        await tx.tokenLedgerEntry.create({
          data: {
            tokenBalanceId: tokenBalance.id,
            userId: redemption.userId,
            type: 'BURN',
            amount,
            direction: 'DEBIT',
            balanceBefore,
            balanceAfter: balanceBefore - amount,
            referenceType: 'RedeemTransaction',
            referenceId: redemptionId,
            chainId,
            txHash,
            blockNumber,
            description: `Redemption detected: ${amount} sGHS sent to burn wallet`,
            status: 'POSTED',
            createdBy: userId,
          },
        });

        // Update burn wallet stats
        await tx.burnWallet.updateMany({
          where: { chainId },
          data: {
            totalReceived: { increment: amount },
            lastUsedAt: new Date(),
          },
        });

        this.logger.log(
          `✅ Updated redemption ${redemptionId} to PENDING. Transaction: ${txHash}`,
        );
      });
    } catch (error) {
      this.logger.error(
        `Error updating redemption ${redemptionId} to PENDING:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Manual check for a specific redemption (can be called via API)
   * Uses smaller block range to avoid rate limits
   */
  async checkRedemptionManually(redemptionId: string): Promise<{
    found: boolean;
    txHash?: string;
    blockNumber?: number;
  }> {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: {
        wallet: {
          select: {
            address: true,
          },
        },
      },
    });

    if (!redemption) {
      throw new Error(`Redemption ${redemptionId} not found`);
    }

    if (redemption.status !== 'AWAITING_SGHS') {
      return {
        found: false,
      };
    }

    // Use the same logic as cron job but with smaller block range for manual checks
    const chainId = redemption.chainId;
    const expectedAmount = redemption.cryptoAmount.toNumber();
    const userWalletAddress = redemption.wallet.address.toLowerCase();

    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      throw new Error(
        `No active burn wallet found for chain ${chainId}. Please configure a burn wallet for this chain.`,
      );
    }

    const burnWalletAddressLower = burnWalletAddress.toLowerCase();

    // Get provider from chain config
    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new Error(`Chain ${chainId} not found`);
    }

    const provider = new ethers.JsonRpcProvider(chain.rpcUrl, {
      name: chain.name,
      chainId: parseInt(chainId, 10),
    }, {
      staticNetwork: true, // Prevent automatic network detection spam
    });

    // Get contract - try from TokenBurnService first, otherwise create read-only instance
    let contract = this.tokenBurnService.getSGHSContract(chainId);
    if (!contract) {
      // Contract not initialized (e.g., missing private key), create read-only instance for monitoring
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        throw new Error(
          `No sGHS contract address configured for chain ${chainId}`,
        );
      }

      // Create read-only contract instance for event queries
      contract = new ethers.Contract(
        sghsConfig.contractAddress,
        ERC20_TRANSFER_ABI,
        provider,
      );
    }

    // Calculate block range - use chain-specific estimates and wider range for manual checks
    const currentBlock = await provider.getBlockNumber();
    const redemptionAgeMs = Date.now() - redemption.createdAt.getTime();
    const redemptionAgeMinutes = redemptionAgeMs / (60 * 1000);

    // Estimate blocks per minute (varies by chain) - same as cron job
    let blocksPerMinute = 5; // Conservative default
    if (chainId === '84532' || chainId === '8453') {
      blocksPerMinute = 30; // Base: ~2 sec/block
    } else if (chainId === '56' || chainId === '97') {
      blocksPerMinute = 20; // BSC: ~3 sec/block
    } else if (chainId === '1' || chainId === '11155111') {
      blocksPerMinute = 5; // Ethereum: ~12 sec/block
    }

    const redemptionAgeBlocks = Math.floor(
      redemptionAgeMinutes * blocksPerMinute,
    );

    // IMPORTANT: Users might send the transaction BEFORE creating the redemption
    // So we need to check blocks BEFORE the redemption creation time too
    // Use wider range for manual checks (up to 2000 blocks, but with buffer before creation)
    const bufferBeforeCreation = 30 * blocksPerMinute; // 30 minutes before
    const bufferAfterCreation = 10 * blocksPerMinute; // 10 minutes after
    const totalBlocksToCheck = Math.min(
      2000, // Max 2000 blocks for manual checks
      redemptionAgeBlocks + bufferBeforeCreation + bufferAfterCreation,
    );
    const fromBlock = Math.max(0, currentBlock - totalBlocksToCheck);

    this.logger.log(
      `Manual check for redemption ${redemptionId}: checking blocks ${fromBlock}-${currentBlock} (${totalBlocksToCheck} blocks, age: ${redemptionAgeMinutes.toFixed(1)}m). Looking for ${expectedAmount} sGHS from ${userWalletAddress} to ${burnWalletAddressLower}`,
    );
    this.logger.log(
      `📋 Block range includes 30 minutes BEFORE redemption creation to catch early transactions. Redemption created at block ~${currentBlock - redemptionAgeBlocks}, checking from block ${fromBlock}`,
    );

    // Query ALL Transfer events TO the burn wallet (more reliable than filtering by from address)
    // This approach is more reliable because it catches all transfers to burn wallet, then filters
    let filter: ethers.ContractEventName | ethers.EventFilter;
    try {
      // Create filter for transfers TO burn wallet (from address = null means any)
      filter = contract.filters.Transfer(null, burnWalletAddressLower);
      this.logger.log(
        `🔍 Filter created: Transfer(null, ${burnWalletAddressLower})`,
      );
    } catch (filterError) {
      // If filter creation fails, we'll query all Transfer events and filter in code
      this.logger.warn(
        `Filter creation failed, will query all Transfer events: ${filterError}`,
      );
      filter = contract.filters.Transfer();
    }

    // Query events with retry logic and chunking
    let allEvents: ethers.Log[] = [];
    try {
      allEvents = await this.queryEventsWithRetry(
        contract,
        filter,
        fromBlock,
        currentBlock,
        redemptionId,
        2, // 2 retries for manual checks
      );
    } catch (error: any) {
      // If rate limited, return a user-friendly response
      const errorMessage = error?.message || '';
      const isRateLimit =
        error?.isRateLimit === true ||
        error?.code === 'BAD_DATA' ||
        error?.code === -32005 ||
        errorMessage.toLowerCase().includes('rate limit') ||
        errorMessage.includes('Rate limit exceeded') ||
        errorMessage.includes('rate limit exceeded') ||
        errorMessage.includes('Will retry in next cycle') ||
        error?.value?.[0]?.error?.code === -32005;

      if (isRateLimit) {
        this.logger.warn(
          `Rate limit hit during manual check for redemption ${redemptionId}. Please try again later or provide a transaction hash.`,
        );
        return {
          found: false,
        };
      }
      // Re-throw other errors
      throw error;
    }

    this.logger.log(
      `📊 Found ${allEvents.length} Transfer event(s) to burn wallet ${burnWalletAddressLower} on chain ${chainId}`,
    );
    this.logger.log(
      `🔍 Expected: from=${userWalletAddress}, to=${burnWalletAddressLower}, amount=${expectedAmount} sGHS`,
    );

    // Log all events for debugging - show full addresses
    if (allEvents.length > 0) {
      this.logger.log(
        `📋 All transfers to burn wallet (showing full addresses):`,
      );
      allEvents.forEach((event, idx) => {
        if (
          'args' in event &&
          event.args &&
          Array.isArray(event.args) &&
          event.args.length >= 3
        ) {
          const from = event.args[0]?.toString().toLowerCase();
          const to = event.args[1]?.toString().toLowerCase();
          const value = event.args[2];
          const amount = parseFloat(ethers.formatUnits(value, 2));
          this.logger.log(
            `  ${idx + 1}. Block ${event.blockNumber}: ${amount} sGHS from ${from} to ${to}, txHash: ${event.transactionHash}`,
          );
          this.logger.log(
            `     - From matches expected: ${from === userWalletAddress}, To matches burn wallet: ${to === burnWalletAddressLower}, Amount diff: ${Math.abs(amount - expectedAmount)}`,
          );
        }
      });
    } else {
      this.logger.warn(
        `⚠️ No Transfer events found to burn wallet ${burnWalletAddressLower}. This could mean:`,
      );
      this.logger.warn(`   1. Transaction hasn't been sent yet`);
      this.logger.warn(
        `   2. Transaction went to a different address (not the burn wallet)`,
      );
      this.logger.warn(
        `   3. Transaction is outside the block range (${fromBlock}-${currentBlock})`,
      );
      this.logger.warn(
        `   4. Burn wallet address mismatch - expected: ${burnWalletAddressLower}`,
      );
    }

    // Find matching event - check all transfers to burn wallet and match by from address and amount
    const tolerance = 0.01;
    const matchingEvent = allEvents.find((event): event is ethers.EventLog => {
      if (
        !('args' in event) ||
        !event.args ||
        !Array.isArray(event.args) ||
        event.args.length < 3
      ) {
        return false;
      }

      const from = event.args[0]?.toString().toLowerCase();
      const to = event.args[1]?.toString().toLowerCase();
      const value = event.args[2];

      // Verify it's going to the burn wallet
      if (to !== burnWalletAddressLower) {
        this.logger.debug(
          `❌ To address mismatch: got ${to}, expected ${burnWalletAddressLower}`,
        );
        return false;
      }

      // Match by from address (case-insensitive comparison)
      if (from !== userWalletAddress) {
        this.logger.debug(
          `❌ From address mismatch: got ${from}, expected ${userWalletAddress}`,
        );
        return false;
      }

      // Match by amount (with tolerance)
      const amount = parseFloat(ethers.formatUnits(value, 2));
      const amountDiff = Math.abs(amount - expectedAmount);

      if (amountDiff > tolerance) {
        this.logger.debug(
          `❌ Amount mismatch: got ${amount} sGHS, expected ${expectedAmount} sGHS, diff: ${amountDiff}`,
        );
        return false;
      }

      this.logger.log(
        `✅ Found matching event! Block ${event.blockNumber}, txHash: ${event.transactionHash}`,
      );
      return true;
    });

    if (matchingEvent) {
      const txHash = matchingEvent.transactionHash;
      const blockNumber = matchingEvent.blockNumber;

      await this.updateRedemptionToPending(
        redemptionId,
        txHash,
        blockNumber,
        redemption.userId,
      );

      return {
        found: true,
        txHash,
        blockNumber,
      };
    }

    // Fallback: Check if there are any transfers from the user's address with matching amount
    // This helps identify if the transaction went to the wrong address
    // (tolerance already declared above)
    const anyMatchingFromAndAmount = allEvents.find(
      (event): event is ethers.EventLog => {
        if (
          !('args' in event) ||
          !event.args ||
          !Array.isArray(event.args) ||
          event.args.length < 3
        ) {
          return false;
        }

        const from = event.args[0]?.toString().toLowerCase();
        const to = event.args[1]?.toString().toLowerCase();
        const value = event.args[2];

        // Match by from address and amount, regardless of "to" address
        if (from !== userWalletAddress) {
          return false;
        }

        const amount = parseFloat(ethers.formatUnits(value, 2));
        const amountDiff = Math.abs(amount - expectedAmount);

        if (amountDiff > tolerance) {
          return false;
        }

        // Found a match by from and amount, but "to" is different
        this.logger.warn(
          `⚠️ Found transfer with matching from address and amount, but wrong "to" address!`,
        );
        this.logger.warn(`   From: ${from} (matches)`);
        this.logger.warn(`   To: ${to} (expected ${burnWalletAddressLower})`);
        this.logger.warn(
          `   Amount: ${amount} sGHS (matches expected ${expectedAmount})`,
        );
        this.logger.warn(
          `   Transaction: ${event.transactionHash} at block ${event.blockNumber}`,
        );
        this.logger.warn(
          `   ⚠️ User may have sent tokens to the wrong address!`,
        );

        return true;
      },
    );

    if (anyMatchingFromAndAmount) {
      // Don't update redemption, but log the issue
      this.logger.error(
        `❌ Transaction found but sent to wrong address! Expected burn wallet ${burnWalletAddressLower}, but got ${anyMatchingFromAndAmount.args[1]?.toString().toLowerCase()}`,
      );
    }

    return {
      found: false,
    };
  }

  /**
   * Check a specific transaction hash to see if it matches a redemption
   */
  async checkSpecificTransaction(
    redemptionId: string,
    txHash: string,
  ): Promise<{
    found: boolean;
    matches: boolean;
    txHash?: string;
    blockNumber?: number;
    details?: {
      from: string;
      to: string;
      amount: number;
      expectedAmount: number;
      amountDiff: number;
    };
    error?: string;
  }> {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: {
        wallet: {
          select: {
            address: true,
          },
        },
      },
    });

    if (!redemption) {
      throw new Error(`Redemption ${redemptionId} not found`);
    }

    if (redemption.status !== 'AWAITING_SGHS') {
      return {
        found: false,
        matches: false,
        error: `Redemption status is ${redemption.status}, expected AWAITING_SGHS`,
      };
    }

    const chainId = redemption.chainId;
    const expectedAmount = redemption.cryptoAmount.toNumber();
    const userWalletAddress = redemption.wallet.address.toLowerCase();

    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      throw new Error(
        `No active burn wallet found for chain ${chainId}. Please configure a burn wallet for this chain.`,
      );
    }

    const burnWalletAddressLower = burnWalletAddress.toLowerCase();

    // Get provider from chain config
    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new Error(`Chain ${chainId} not found`);
    }

    const provider = new ethers.JsonRpcProvider(chain.rpcUrl, {
      name: chain.name,
      chainId: parseInt(chainId, 10),
    }, {
      staticNetwork: true, // Prevent automatic network detection spam
    });

    // Get contract - try from TokenBurnService first, otherwise create read-only instance
    let contract = this.tokenBurnService.getSGHSContract(chainId);
    if (!contract) {
      // Contract not initialized (e.g., missing private key), create read-only instance for monitoring
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        throw new Error(
          `No sGHS contract address configured for chain ${chainId}`,
        );
      }

      // Create read-only contract instance for event queries
      contract = new ethers.Contract(
        sghsConfig.contractAddress,
        ERC20_TRANSFER_ABI,
        provider,
      );
    }

    try {
      // Get transaction receipt
      const receipt = await provider.getTransactionReceipt(txHash);
      if (!receipt) {
        return {
          found: false,
          matches: false,
          error: 'Transaction not found or not yet confirmed',
        };
      }

      const blockNumber = receipt.blockNumber;
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        return {
          found: false,
          matches: false,
          error: `No sGHS contract address configured for chain ${chainId}`,
        };
      }

      const contractAddressLower = sghsConfig.contractAddress.toLowerCase();

      // Parse logs from the receipt to find Transfer events
      // Transfer event signature: Transfer(address indexed from, address indexed to, uint256 value)
      const transferTopic = ethers.id('Transfer(address,address,uint256)');

      // Find Transfer events in the transaction logs
      const transferLogs = receipt.logs.filter((log) => {
        // Check if log is from the sGHS contract
        if (log.address.toLowerCase() !== contractAddressLower) {
          return false;
        }
        // Check if it's a Transfer event (first topic is the event signature)
        return log.topics[0] === transferTopic;
      });

      if (transferLogs.length === 0) {
        return {
          found: true,
          matches: false,
          txHash,
          blockNumber,
          error:
            'No Transfer event found in this transaction from the sGHS contract',
        };
      }

      // Parse each Transfer event
      for (const log of transferLogs) {
        try {
          // Parse the log using the contract interface
          const parsedLog = contract.interface.parseLog({
            topics: log.topics as string[],
            data: log.data,
          });

          if (!parsedLog || parsedLog.name !== 'Transfer') {
            continue;
          }

          // Extract event arguments
          const from = parsedLog.args[0]?.toString().toLowerCase();
          const to = parsedLog.args[1]?.toString().toLowerCase();
          const value = parsedLog.args[2];
          const amount = parseFloat(ethers.formatUnits(value, 2));

          const tolerance = 0.01;
          const amountDiff = Math.abs(amount - expectedAmount);
          const fromMatches = from === userWalletAddress;
          const toMatches = to === burnWalletAddressLower;
          const amountMatches = amountDiff <= tolerance;

          // Special case: Allow self-transfers from burn wallet to burn wallet (for testing)
          // This happens when testing with the burn wallet itself
          const isSelfTransferFromBurnWallet =
            from === burnWalletAddressLower && to === burnWalletAddressLower;
          const isFromBurnWallet = from === burnWalletAddressLower;

          // Match if: (from matches user wallet OR from is burn wallet for testing) AND to matches burn wallet AND amount matches
          const matches =
            (fromMatches || isFromBurnWallet) && toMatches && amountMatches;

          if (isSelfTransferFromBurnWallet) {
            this.logger.warn(
              `⚠️ Self-transfer detected for redemption ${redemptionId}: Transaction ${txHash} is from burn wallet to burn wallet (testing scenario). Amount: ${amount} sGHS, Expected: ${expectedAmount} sGHS`,
            );
          } else if (isFromBurnWallet) {
            this.logger.warn(
              `⚠️ Transfer from burn wallet detected for redemption ${redemptionId}: Transaction ${txHash} is from burn wallet (testing scenario). Expected from user wallet: ${userWalletAddress}`,
            );
          }

          this.logger.log(
            `🔍 Transaction ${txHash} check for redemption ${redemptionId}: from=${fromMatches || isFromBurnWallet} (${from} vs ${userWalletAddress}), to=${toMatches} (${to} vs ${burnWalletAddressLower}), amount=${amountMatches} (${amount} vs ${expectedAmount}, diff=${amountDiff})`,
          );

          if (matches) {
            // Update redemption
            await this.updateRedemptionToPending(
              redemptionId,
              txHash,
              blockNumber,
              redemption.userId,
            );

            return {
              found: true,
              matches: true,
              txHash,
              blockNumber,
              details: {
                from: from || '',
                to: to || '',
                amount,
                expectedAmount,
                amountDiff,
              },
            };
          }

          // If this is the first Transfer event we check, return its details even if it doesn't match
          // (in case there are multiple transfers in the transaction)
          return {
            found: true,
            matches: false,
            txHash,
            blockNumber,
            details: {
              from: from || '',
              to: to || '',
              amount,
              expectedAmount,
              amountDiff,
            },
            error: `Mismatch: from=${fromMatches || isFromBurnWallet} (found: ${from}, expected: ${userWalletAddress}${isFromBurnWallet ? ' [testing: from burn wallet]' : ''}), to=${toMatches} (found: ${to}, expected: ${burnWalletAddressLower}), amount=${amountMatches}`,
          };
        } catch (parseError) {
          this.logger.warn(
            `Error parsing Transfer event from transaction ${txHash}:`,
            parseError,
          );
          continue;
        }
      }

      // If we get here, we found Transfer events but none matched
      return {
        found: true,
        matches: false,
        txHash,
        blockNumber,
        error: 'Transfer events found but none matched the redemption criteria',
      };
    } catch (error: any) {
      this.logger.error(`Error checking transaction ${txHash}:`, error);
      return {
        found: false,
        matches: false,
        txHash,
        error: error.message || 'Error checking transaction',
      };
    }
  }
}
