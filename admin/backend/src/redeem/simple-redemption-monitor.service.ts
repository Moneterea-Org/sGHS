import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { TokenBurnService } from 'src/blockchain-config/token-burn.service';
import { ethers } from 'ethers';

/**
 * Simple, Reliable Redemption Monitor
 *
 * Strategy:
 * 1. Check NEW redemptions (0-10 min old) every 30 seconds - they're most likely to have recent transactions
 * 2. Check OLDER redemptions (10-60 min old) every 2 minutes - less frequent but still catches them
 * 3. Check VERY OLD redemptions (60+ min) every 10 minutes - just in case
 *
 * This prioritizes recent transactions where detection is most important,
 * while still catching older ones without overwhelming the RPC.
 */
@Injectable()
export class SimpleRedemptionMonitorService {
  private readonly logger = new Logger(SimpleRedemptionMonitorService.name);
  private readonly PROCESSING = new Set<string>();

  // Block time estimates per chain (blocks per minute)
  private readonly BLOCKS_PER_MINUTE: Record<string, number> = {
    '84532': 30, // Base Sepolia: ~2 sec/block
    '8453': 30, // Base Mainnet: ~2 sec/block
    '56': 20, // BSC Mainnet: ~3 sec/block
    '97': 20, // BSC Testnet: ~3 sec/block
    '1': 5, // Ethereum: ~12 sec/block
    '11155111': 5, // Sepolia: ~12 sec/block
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly tokenBurnService: TokenBurnService,
  ) {}

  /**
   * Check recent redemptions (0-30 minutes old) - most likely to have transactions
   * Extended to 30 minutes to catch more redemptions
   */
  @Cron('*/30 * * * * *') // Every 30 seconds
  async checkRecentRedemptions() {
    await this.checkRedemptions({
      minAge: 0,
      maxAge: 30, // 0-30 minutes old (extended from 10)
      description: 'recent',
    });
  }

  /**
   * Check older redemptions (30-120 minutes old) - less frequent
   */
  @Cron('0 */2 * * * *') // Every 2 minutes
  async checkOlderRedemptions() {
    await this.checkRedemptions({
      minAge: 30,
      maxAge: 120, // 30-120 minutes old
      description: 'older',
    });
  }

  /**
   * Check very old redemptions (60+ minutes) - just in case
   */
  @Cron('0 */10 * * * *') // Every 10 minutes
  async checkVeryOldRedemptions() {
    await this.checkRedemptions({
      minAge: 60,
      maxAge: 1440, // 60 minutes to 24 hours
      description: 'very old',
    });
  }

  private async checkRedemptions(options: {
    minAge: number; // minutes
    maxAge: number; // minutes
    description: string;
  }) {
    const { minAge, maxAge, description } = options;

    const minDate = new Date(Date.now() - maxAge * 60 * 1000);
    const maxDate = new Date(Date.now() - minAge * 60 * 1000);

    try {
      const redemptions = await this.prisma.redeemTransaction.findMany({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: {
            gte: minDate,
            lte: maxDate,
          },
        },
        include: {
          wallet: { select: { address: true } },
          user: { select: { id: true, email: true } },
        },
        take: 20, // Process in small batches
      });

      if (redemptions.length === 0) {
        return;
      }

      this.logger.log(
        `Checking ${redemptions.length} ${description} AWAITING_SGHS redemptions`,
      );

      // Process sequentially to avoid rate limits
      for (const redemption of redemptions) {
        if (this.PROCESSING.has(redemption.id)) {
          continue; // Skip if already processing
        }

        await this.checkSingleRedemption(redemption);

        // Small delay between checks
        await new Promise((resolve) => setTimeout(resolve, 2000));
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
      this.logger.error(`Error checking ${description} redemptions:`, error);
    }
  }

  private async checkSingleRedemption(redemption: any) {
    const redemptionId = redemption.id;

    if (this.PROCESSING.has(redemptionId)) {
      return;
    }

    this.PROCESSING.add(redemptionId);

    try {
      const chainId = redemption.chainId;
      const expectedAmount = redemption.cryptoAmount.toNumber();
      const userWalletAddress = redemption.wallet.address.toLowerCase();

      this.logger.log(
        `🔍 Starting check for redemption ${redemptionId}: chainId=${chainId}, amount=${expectedAmount}, userWallet=${userWalletAddress}`,
      );

      // Get burn wallet
      const burnWalletAddress =
        await this.tokenBurnService.getBurnWalletAddress(chainId);
      if (!burnWalletAddress) {
        this.logger.warn(
          `No burn wallet for chain ${chainId}, skipping redemption ${redemptionId}`,
        );
        this.PROCESSING.delete(redemptionId);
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
        this.PROCESSING.delete(redemptionId);
        return;
      }

      // Get chain config
      const chain = this.chainConfigService.getChain(chainId);
      if (!chain) {
        this.logger.warn(`Chain ${chainId} not found`);
        this.PROCESSING.delete(redemptionId);
        return;
      }

      // Get contract address
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        this.logger.warn(`No sGHS contract for chain ${chainId}`);
        this.PROCESSING.delete(redemptionId);
        return;
      }

      // For BSC testnet (chain 97), use alternative RPC URLs if available to avoid rate limits
      let rpcUrl = chain.rpcUrl;
      if (chainId === '97' && chain.rpcUrls && chain.rpcUrls.length > 0) {
        // Try to use an alternative RPC URL for BSC testnet if available
        // BSC testnet public RPCs are often rate-limited
        const alternativeRpc = chain.rpcUrls.find(url => url !== chain.rpcUrl) || chain.rpcUrl;
        if (alternativeRpc !== chain.rpcUrl) {
          this.logger.log(`Using alternative RPC URL for BSC testnet: ${alternativeRpc}`);
          rpcUrl = alternativeRpc;
        }
      }

      this.logger.log(
        `🔗 Creating provider for chain ${chainId} (${chain.name}) using RPC: ${rpcUrl}`,
      );

      // Create provider with static network to avoid automatic network detection
      // This prevents "failed to detect network" spam when RPC is down/slow
      let provider = new ethers.JsonRpcProvider(rpcUrl, {
        name: chain.name,
        chainId: parseInt(chainId, 10),
      }, {
        staticNetwork: true, // Prevent automatic network detection
      });
      let contract = new ethers.Contract(
        sghsConfig.contractAddress,
        [
          'event Transfer(address indexed from, address indexed to, uint256 value)',
        ],
        provider,
      );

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
              staticNetwork: true, // Prevent automatic network detection
            });
            contract = new ethers.Contract(
              sghsConfig.contractAddress,
              [
                'event Transfer(address indexed from, address indexed to, uint256 value)',
              ],
              provider,
            );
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
              this.PROCESSING.delete(redemptionId);
              return;
            }
          } else {
            this.PROCESSING.delete(redemptionId);
            return;
          }
        } else {
          this.PROCESSING.delete(redemptionId);
          return;
        }
      }

      // Calculate block range based on redemption age
      const redemptionAgeMs = Date.now() - redemption.createdAt.getTime();
      const redemptionAgeMinutes = redemptionAgeMs / (60 * 1000);

      const blocksPerMinute = this.BLOCKS_PER_MINUTE[chainId] || 5;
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
      const totalBlocksToCheck = Math.min(
        20000, // Max blocks to check
        currentBlock - fromBlock,
      );

      this.logger.log(
        `📋 Block range calculation: redemptionAge=${redemptionAgeMinutes.toFixed(1)}m (~${redemptionAgeBlocks} blocks), bufferBefore=${(bufferBeforeCreation / blocksPerMinute).toFixed(1)}m (~${bufferBeforeCreation} blocks), total=${totalBlocksToCheck} blocks, fromBlock=${fromBlock}`,
      );

      this.logger.log(
        `📋 Block range calculation: redemptionAge=${redemptionAgeMinutes.toFixed(1)}m (~${redemptionAgeBlocks} blocks), estimatedRedemptionBlock=${estimatedRedemptionBlock}, bufferBefore=${(bufferBeforeCreation / blocksPerMinute).toFixed(1)}m (~${bufferBeforeCreation} blocks), checking blocks ${fromBlock}-${currentBlock} (${totalBlocksToCheck} blocks)`,
      );
      this.logger.log(
        `🔍 Checking redemption ${redemptionId}: blocks ${fromBlock}-${currentBlock} (${totalBlocksToCheck} blocks, age: ${redemptionAgeMinutes.toFixed(1)}m). Looking for ${expectedAmount} sGHS from ${userWalletAddress} to ${burnWalletAddressLower}`,
      );
      this.logger.log(
        `📋 Details: Contract=${sghsConfig.contractAddress.slice(0, 8)}..., BurnWallet=${burnWalletAddressLower}, UserWallet=${userWalletAddress}, Chain=${chainId}`,
      );

      // Query ALL Transfer events TO the burn wallet
      // Try both approaches: with filter and without (query all then filter)
      // First, try with filter (to address only)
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

      // Query in small chunks to avoid rate limits
      // Use smaller chunks for BSC to reduce rate limit issues
      const chunkSize = chainId === '97' ? 25 : 50; // Smaller chunks for BSC testnet
      let allEvents: ethers.Log[] = [];
      let chunksQueried = 0;
      let rateLimitRetries = 0;
      const MAX_RATE_LIMIT_RETRIES = 3;

      for (let start = fromBlock; start <= currentBlock; start += chunkSize) {
        const end = Math.min(start + chunkSize - 1, currentBlock);
        chunksQueried++;

        try {
          this.logger.debug(
            `Querying chunk ${chunksQueried}: blocks ${start}-${end} for redemption ${redemptionId} on chain ${chainId}`,
          );
          const events = await contract.queryFilter(filter, start, end);
          this.logger.debug(
            `Chunk ${chunksQueried} returned ${events.length} events`,
          );
          allEvents = allEvents.concat(events);
          rateLimitRetries = 0; // Reset retry counter on success

          // Longer delay for BSC to avoid rate limits
          const delay = chainId === '97' ? 2000 : 1000; // 2 seconds for BSC, 1 second for others
          await new Promise((resolve) => setTimeout(resolve, delay));
        } catch (error: any) {
          // Check if it's a rate limit error
          const isRateLimit =
            error?.code === 'BAD_DATA' ||
            error?.code === -32005 ||
            error?.code === 'SERVER_ERROR' ||
            error?.message?.includes('rate limit') ||
            error?.message?.includes('too many requests') ||
            error?.message?.includes('429');

          if (isRateLimit) {
            rateLimitRetries++;
            this.logger.warn(
              `Rate limit hit for redemption ${redemptionId} at chunk ${chunksQueried} on chain ${chainId} (attempt ${rateLimitRetries}/${MAX_RATE_LIMIT_RETRIES})`,
            );

            // For BSC, try switching to alternative RPC if available
            if (chainId === '97' && rateLimitRetries === 1 && chain.rpcUrls && chain.rpcUrls.length > 1) {
              const alternativeRpc = chain.rpcUrls.find(url => url !== rpcUrl);
              if (alternativeRpc) {
                this.logger.log(
                  `Switching to alternative RPC for BSC testnet: ${alternativeRpc}`,
                );
                rpcUrl = alternativeRpc;
                provider = new ethers.JsonRpcProvider(rpcUrl, {
                  name: chain.name,
                  chainId: parseInt(chainId, 10),
                }, {
                  staticNetwork: true, // Prevent automatic network detection
                });
                contract = new ethers.Contract(
                  sghsConfig.contractAddress,
                  [
                    'event Transfer(address indexed from, address indexed to, uint256 value)',
                  ],
                  provider,
                );
                // Wait longer before retrying
                await new Promise((resolve) => setTimeout(resolve, 5000));
                continue; // Retry the same chunk with new RPC
              }
            }

            if (rateLimitRetries >= MAX_RATE_LIMIT_RETRIES) {
              this.logger.warn(
                `Rate limit exhausted for redemption ${redemptionId} on chain ${chainId} after ${rateLimitRetries} attempts. Will retry in next cycle.`,
              );
              this.PROCESSING.delete(redemptionId);
              return;
            }

            // Exponential backoff: wait longer on each retry
            const backoffDelay = Math.min(10000 * rateLimitRetries, 30000); // Up to 30 seconds
            this.logger.log(
              `Waiting ${backoffDelay}ms before retrying chunk ${chunksQueried}...`,
            );
            await new Promise((resolve) => setTimeout(resolve, backoffDelay));
            continue; // Retry the same chunk
          }

          // For other errors, log and throw
          this.logger.error(
            `Error querying chunk ${chunksQueried} for redemption ${redemptionId} on chain ${chainId}:`,
            error,
          );
          
          // For BSC, some errors might be recoverable (network issues, etc.)
          if (chainId === '97' && error?.code === 'NETWORK_ERROR') {
            this.logger.warn(
              `Network error for BSC testnet, will retry in next cycle`,
            );
            this.PROCESSING.delete(redemptionId);
            return;
          }
          
          throw error;
        }
      }

      this.logger.log(
        `📊 Queried ${chunksQueried} chunks (${totalBlocksToCheck} blocks total), found ${allEvents.length} total Transfer event(s) to burn wallet ${burnWalletAddressLower} on chain ${chainId}`,
      );

      // If we found 0 events, let's verify the contract and addresses are correct
      if (allEvents.length === 0) {
        this.logger.warn(
          `⚠️ No Transfer events found. Verifying setup: Contract=${sghsConfig.contractAddress}, BurnWallet=${burnWalletAddressLower}, Chain=${chainId}, BlockRange=${fromBlock}-${currentBlock}`,
        );

        // Check if there are ANY transfers to the burn wallet in a wider range (last 1000 blocks)
        try {
          const widerFromBlock = Math.max(0, currentBlock - 1000);
          this.logger.log(
            `🔍 Checking wider range (last 1000 blocks: ${widerFromBlock}-${currentBlock}) for ANY transfers to burn wallet...`,
          );
          const widerFilter = contract.filters.Transfer(
            null,
            burnWalletAddressLower,
          );
          const widerEvents = await contract.queryFilter(
            widerFilter,
            widerFromBlock,
            currentBlock,
          );
          this.logger.log(
            `📊 Found ${widerEvents.length} transfer(s) to burn wallet in wider range (last 1000 blocks)`,
          );

          if (widerEvents.length > 0) {
            // Log the most recent transfers
            const recentEvents = widerEvents.slice(-5);
            this.logger.log(`📋 Recent transfers to burn wallet:`);
            recentEvents.forEach((event, idx) => {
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
                  `  ${idx + 1}. Block ${event.blockNumber}: ${amount} sGHS from ${from.slice(0, 10)}... to ${to.slice(0, 10)}..., txHash: ${event.transactionHash}`,
                );
              }
            });

            // Check if any of these transfers match our redemption
            const matchingInWiderRange = widerEvents.find(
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
                const amount = parseFloat(ethers.formatUnits(value, 2));
                const amountDiff = Math.abs(amount - expectedAmount);
                return (
                  from === userWalletAddress &&
                  to === burnWalletAddressLower &&
                  amountDiff <= 0.01
                );
              },
            );

            if (matchingInWiderRange) {
              this.logger.log(
                `✅ Found matching transaction in wider range! Block ${matchingInWiderRange.blockNumber}, txHash: ${matchingInWiderRange.transactionHash}`,
              );
              // Update redemption
              await this.updateRedemptionToPending(
                redemptionId,
                matchingInWiderRange.transactionHash,
                matchingInWiderRange.blockNumber,
                redemption.userId,
              );
              this.PROCESSING.delete(redemptionId);
              return;
            } else {
              this.logger.warn(
                `⚠️ Found transfers to burn wallet, but none match redemption ${redemptionId}. Expected: ${expectedAmount} sGHS from ${userWalletAddress}`,
              );
            }
          } else {
            this.logger.warn(
              `⚠️ No transfers found to burn wallet ${burnWalletAddressLower} in the last 1000 blocks. Either the transaction hasn't been sent yet, or it's going to a different address.`,
            );
          }
        } catch (widerError) {
          this.logger.error(`Error checking wider range: ${widerError}`);
        }
      }

      this.logger.log(
        `📊 Found ${allEvents.length} Transfer event(s) to burn wallet ${burnWalletAddressLower.slice(0, 8)}... on chain ${chainId}. Now matching by from address and amount.`,
      );

      // Find matching event - now we check all transfers to burn wallet and match by from address
      const tolerance = 0.01;
      const matchingEvent = allEvents.find(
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

          // Verify it's going to the burn wallet
          if (to !== burnWalletAddressLower) {
            return false;
          }

          // Special case: Allow transfers from burn wallet itself (for testing)
          const isFromBurnWallet = from === burnWalletAddressLower;
          const isSelfTransfer =
            from === burnWalletAddressLower && to === burnWalletAddressLower;

          // Match by from address (case-insensitive comparison)
          // Allow if from matches user wallet OR from is burn wallet (testing scenario)
          if (from !== userWalletAddress && !isFromBurnWallet) {
            // Log for debugging - might help identify address mismatches
            this.logger.debug(
              `Address mismatch for redemption ${redemptionId}: expected ${userWalletAddress.slice(0, 8)}... or burn wallet, got ${from.slice(0, 8)}...`,
            );
            return false;
          }

          if (isSelfTransfer) {
            this.logger.warn(
              `⚠️ Self-transfer detected for redemption ${redemptionId}: from burn wallet to burn wallet (testing scenario)`,
            );
          } else if (isFromBurnWallet) {
            this.logger.warn(
              `⚠️ Transfer from burn wallet detected for redemption ${redemptionId}: testing scenario`,
            );
          }

          // Match by amount (with tolerance)
          const amount = parseFloat(ethers.formatUnits(value, 2));
          const amountDiff = Math.abs(amount - expectedAmount);

          if (amountDiff > tolerance) {
            this.logger.debug(
              `Amount mismatch for redemption ${redemptionId}: expected ${expectedAmount}, got ${amount} (diff: ${amountDiff})`,
            );
            return false;
          }

          return true;
        },
      );

      if (matchingEvent) {
        const txHash = matchingEvent.transactionHash;
        const blockNumber = matchingEvent.blockNumber;

        this.logger.log(
          `✅ Found transaction for redemption ${redemptionId}: ${txHash}`,
        );

        // Update redemption
        await this.updateRedemptionToPending(
          redemptionId,
          txHash,
          blockNumber,
          redemption.userId,
        );
      }
    } catch (error) {
      this.logger.error(`Error checking redemption ${redemptionId}:`, error);
    } finally {
      this.PROCESSING.delete(redemptionId);
    }
  }

  private async updateRedemptionToPending(
    redemptionId: string,
    txHash: string,
    blockNumber: number,
    userId: string,
  ) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const redemption = await tx.redeemTransaction.findUnique({
          where: { id: redemptionId },
          include: {
            wallet: { select: { address: true } },
          },
        });

        if (!redemption || redemption.status !== 'AWAITING_SGHS') {
          return; // Already processed or status changed
        }

        // Check if redemption already has a userTxHash set
        if (redemption.userTxHash) {
          if (redemption.userTxHash === txHash) {
            // Same hash already set - might be a duplicate call
            this.logger.warn(
              `Redemption ${redemptionId} already has userTxHash ${txHash}. Skipping update.`,
            );
            return;
          } else {
            // Different hash already set - this shouldn't happen
            this.logger.error(
              `Redemption ${redemptionId} already has a different userTxHash: ${redemption.userTxHash}. Cannot assign new hash ${txHash}.`,
            );
            throw new Error(
              `Redemption already has a different transaction hash assigned`,
            );
          }
        }

        // Check if this transaction hash is already assigned to another redemption
        const existingRedemption = await tx.redeemTransaction.findUnique({
          where: { userTxHash: txHash },
          select: { id: true, status: true },
        });

        if (existingRedemption) {
          // Different redemption has this hash - this is a conflict
          this.logger.error(
            `Transaction hash ${txHash} is already assigned to redemption ${existingRedemption.id} (status: ${existingRedemption.status}). Cannot assign to redemption ${redemptionId}.`,
          );
          throw new Error(
            `Transaction hash ${txHash} is already assigned to another redemption`,
          );
        }

        const amount = redemption.cryptoAmount.toNumber();

        // Update redemption
        await tx.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            status: 'PENDING',
            userTxHash: txHash,
            userTxBlockNumber: blockNumber,
            receivedAt: new Date(),
          },
        });

        // Deduct token balance
        await tx.tokenBalancePerChain.updateMany({
          where: {
            userId: redemption.userId,
            chainId: redemption.chainId,
          },
          data: {
            netPlatformBalance: {
              decrement: amount,
            },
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
   * Manually check a specific redemption (for API endpoints)
   */
  async checkRedemptionManually(redemptionId: string): Promise<{
    found: boolean;
    txHash?: string;
    blockNumber?: number;
    error?: string;
  }> {
    try {
      const redemption = await this.prisma.redeemTransaction.findUnique({
        where: { id: redemptionId },
        include: {
          wallet: { select: { address: true } },
          user: { select: { id: true, email: true } },
        },
      });

      if (!redemption) {
        return { found: false, error: 'Redemption not found' };
      }

      if (redemption.status !== 'AWAITING_SGHS') {
        return {
          found: false,
          error: `Redemption status is ${redemption.status}, expected AWAITING_SGHS`,
        };
      }

      // Use the same check logic
      await this.checkSingleRedemption(redemption);

      // Check if status was updated
      const updated = await this.prisma.redeemTransaction.findUnique({
        where: { id: redemptionId },
        select: { status: true, userTxHash: true, userTxBlockNumber: true },
      });

      if (updated?.status === 'PENDING' && updated.userTxHash) {
        return {
          found: true,
          txHash: updated.userTxHash,
          blockNumber: updated.userTxBlockNumber || undefined,
        };
      }

      return { found: false };
    } catch (error: any) {
      this.logger.error(`Error in manual check for ${redemptionId}:`, error);
      return {
        found: false,
        error: error.message || 'Error checking redemption',
      };
    }
  }
}
