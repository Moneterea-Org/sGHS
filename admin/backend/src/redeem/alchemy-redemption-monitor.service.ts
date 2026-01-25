import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenBurnService } from 'src/blockchain-config/token-burn.service';
import { Decimal } from '@prisma/client/runtime/library';
import axios, { AxiosInstance } from 'axios';

/**
 * Alchemy-Enhanced Redemption Monitor Service
 *
 * Uses Alchemy's Enhanced APIs for fast, reliable event queries
 * - No filter expiration issues
 * - Much faster than direct RPC queries
 * - Better rate limits
 * - Historical data support
 *
 * Alternative: Can also use Alchemy Webhooks for real-time notifications
 */
@Injectable()
export class AlchemyRedemptionMonitorService {
  private readonly logger = new Logger(AlchemyRedemptionMonitorService.name);
  private readonly alchemyApiKey: string;
  private readonly alchemyClient: AxiosInstance;
  private readonly PROCESSING_REDEMPTIONS = new Set<string>();
  private readonly BLOCK_TRACKER = new Map<string, number>(); // Track last checked block per chain

  // Alchemy network mappings
  // Note: Alchemy Enhanced APIs only support Ethereum-compatible chains
  // BSC (Binance Smart Chain) is NOT supported - will fall back to RedemptionMonitorService
  private readonly ALCHEMY_NETWORKS: Record<string, string> = {
    '8453': 'base-mainnet', // Base Mainnet
    '84532': 'base-sepolia', // Base Sepolia
    // '56': 'bsc-mainnet',      // BSC Mainnet - NOT SUPPORTED by Alchemy
    // '97': 'bsc-testnet',      // BSC Testnet - NOT SUPPORTED by Alchemy
    '1': 'eth-mainnet', // Ethereum Mainnet
    '11155111': 'eth-sepolia', // Sepolia
    '137': 'polygon-mainnet', // Polygon
    '80001': 'polygon-mumbai', // Mumbai
    '42161': 'arb-mainnet', // Arbitrum
    '421614': 'arb-sepolia', // Arbitrum Sepolia
    '10': 'opt-mainnet', // Optimism
    '11155420': 'opt-sepolia', // Optimism Sepolia
  };

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenBurnService: TokenBurnService,
  ) {
    const apiKey = this.configService.get('ALCHEMY_API_KEY') || '';

    // Check if API key is valid (not empty and not a placeholder)
    if (
      !apiKey ||
      apiKey.includes('your-alchemy-api-key') ||
      apiKey.length < 10
    ) {
      this.logger.warn(
        'ALCHEMY_API_KEY not configured or invalid. Alchemy monitoring will be disabled. Please set a valid Alchemy API key in your environment variables.',
      );
      this.alchemyApiKey = '';
    } else {
      this.alchemyApiKey = apiKey;
    }

    // Initialize Alchemy HTTP client
    this.alchemyClient = axios.create({
      baseURL: 'https://eth-mainnet.g.alchemy.com/v2', // Base URL, will be overridden per request
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Main cron job: Check all AWAITING_SGHS redemptions every 20 seconds
   * Faster than current implementation due to Alchemy's optimized APIs
   */
  @Cron('*/20 * * * * *') // Every 20 seconds
  async checkPendingRedemptions() {
    if (!this.alchemyApiKey || this.alchemyApiKey.length < 10) {
      return; // Skip if Alchemy not configured or invalid
    }

    try {
      const pendingRedemptions = await this.prisma.redeemTransaction.findMany({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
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
        take: 50,
      });

      if (pendingRedemptions.length === 0) {
        return;
      }

      // Checking pending redemptions via Alchemy

      // Group by chain for efficient batch processing
      const redemptionsByChain = new Map<string, typeof pendingRedemptions>();
      for (const redemption of pendingRedemptions) {
        const chainId = redemption.chainId;
        if (!redemptionsByChain.has(chainId)) {
          redemptionsByChain.set(chainId, []);
        }
        redemptionsByChain.get(chainId)!.push(redemption);
      }

      // Process each chain in parallel
      await Promise.all(
        Array.from(redemptionsByChain.entries()).map(([chainId, redemptions]) =>
          this.checkRedemptionsForChain(chainId, redemptions),
        ),
      );
    } catch (error: unknown) {
      // Handle database connection errors gracefully
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P1001'
      ) {
        this.logger.warn(
          'Cannot connect to database. Database may be paused or unreachable. Will retry in next cycle.',
        );
        return;
      }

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
      this.logger.error('Error in Alchemy redemption check:', error);
    }
  }

  /**
   * Check redemptions for a specific chain using Alchemy Enhanced APIs
   */
  private async checkRedemptionsForChain(chainId: string, redemptions: any[]) {
    const alchemyNetwork = this.ALCHEMY_NETWORKS[chainId];
    if (!alchemyNetwork) {
      // Silently skip - will be handled by RedemptionMonitorService (RPC-based)
      // This is expected for BSC and other chains not supported by Alchemy
      return;
    }

    // Get burn wallet address for this chain (from database, not in-memory)
    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      this.logger.warn(
        `No active burn wallet found for chain ${chainId}. Please configure a burn wallet for this chain.`,
      );
      return;
    }

    const burnWalletAddressLower = burnWalletAddress.toLowerCase();

    try {
      // Get last checked block for this chain (or use current block - 1000)
      const lastCheckedBlock = this.BLOCK_TRACKER.get(chainId) || 0;

      // Define a type for transfer objects
      type Transfer = {
        blockNum?: string;
        from?: string;
        to?: string;
        value?: number;
        hash?: string;
        [key: string]: any;
      };

      // Use Alchemy's getAssetTransfers API (much faster than queryFilter)
      const transfers: Transfer[] = await this.getAssetTransfers(
        alchemyNetwork,
        burnWalletAddressLower,
        lastCheckedBlock,
      );

      if (transfers.length === 0) {
        return;
      }

      this.logger.log(
        `Found ${transfers.length} transfer(s) to burn wallet on chain ${chainId}`,
      );

      // Process each transfer and match to redemptions
      for (const transfer of transfers) {
        await this.processTransfer(transfer, redemptions, chainId);
      }

      // Update last checked block
      if (transfers.length > 0) {
        const latestBlock = Math.max(
          ...transfers.map((t: Transfer) => parseInt(t.blockNum ?? '0', 16)),
        );
        this.BLOCK_TRACKER.set(chainId, latestBlock);
      }
    } catch (error) {
      this.logger.error(
        `Error checking redemptions for chain ${chainId}:`,
        error,
      );
    }
  }

  /**
   * Get asset transfers using Alchemy Enhanced API
   * Much faster and more reliable than ethers queryFilter
   */
  private async getAssetTransfers(
    network: string,
    toAddress: string,
    fromBlock: number = 0,
  ): Promise<any[]> {
    const url = `https://${network}.g.alchemy.com/v2/${this.alchemyApiKey}`;

    try {
      const response = await this.alchemyClient.post(url, {
        id: 1,
        jsonrpc: '2.0',
        method: 'alchemy_getAssetTransfers',
        params: [
          {
            fromBlock: fromBlock > 0 ? `0x${fromBlock.toString(16)}` : 'latest',
            toBlock: 'latest',
            toAddress,
            category: ['erc20'], // Only ERC-20 tokens
            withMetadata: true,
            excludeZeroValue: true,
            maxCount: 1000, // Max transfers per request
          },
        ],
      });

      if (response.data?.result?.transfers) {
        return response.data.result.transfers;
      }

      return [];
    } catch (error: any) {
      // Handle authentication errors (401)
      if (error.response?.status === 401) {
        this.logger.error(
          'Alchemy API authentication failed (401). Please check your ALCHEMY_API_KEY environment variable. Alchemy monitoring will be disabled.',
        );
        // Disable Alchemy monitoring by clearing the API key
        (this as any).alchemyApiKey = '';
        return [];
      }

      // Handle rate limiting gracefully
      if (error.response?.status === 429) {
        this.logger.warn('Alchemy rate limit hit, will retry on next cycle');
        return [];
      }

      this.logger.error('Error calling Alchemy getAssetTransfers:', error);
      return [];
    }
  }

  /**
   * Process a transfer and match it to pending redemptions
   */
  private async processTransfer(
    transfer: any,
    redemptions: any[],
    chainId: string,
  ) {
    try {
      const fromAddress = transfer.from?.toLowerCase();
      const toAddress = transfer.to?.toLowerCase();
      const value = transfer.value || 0;
      const txHash = transfer.hash;
      const blockNumber = parseInt(transfer.blockNum || '0', 16);

      if (!fromAddress || !toAddress || !txHash || value === 0) {
        return;
      }

      // Find matching redemption
      const tolerance = 0.01; // 1 cent tolerance
      const matchingRedemption = redemptions.find((r) => {
        const userWalletAddress = r.wallet.address.toLowerCase();
        const expectedAmount = r.cryptoAmount.toNumber();

        // Check if from address matches
        if (fromAddress !== userWalletAddress) {
          return false;
        }

        // Check if amount matches (within tolerance)
        const amountDiff = Math.abs(value - expectedAmount);
        return amountDiff <= tolerance;
      });

      if (!matchingRedemption) {
        return; // No matching redemption found
      }

      const redemptionId = matchingRedemption.id;

      // Prevent duplicate processing
      if (this.PROCESSING_REDEMPTIONS.has(redemptionId)) {
        return;
      }

      // Check if already processed
      const existing = await this.prisma.redeemTransaction.findFirst({
        where: { userTxHash: txHash },
      });

      if (existing) {
        // Transaction already processed
        return;
      }

      this.PROCESSING_REDEMPTIONS.add(redemptionId);

      this.logger.log(
        `Found matching transfer for redemption ${redemptionId}: ${txHash}`,
      );

      // Update redemption to PENDING
      await this.updateRedemptionToPending(
        redemptionId,
        txHash,
        blockNumber,
        matchingRedemption.user.id,
      );

      this.PROCESSING_REDEMPTIONS.delete(redemptionId);
    } catch (error) {
      this.logger.error('Error processing transfer:', error);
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
        const redemption = await tx.redeemTransaction.findUnique({
          where: { id: redemptionId },
        });

        if (!redemption || redemption.status !== 'AWAITING_SGHS') {
          return;
        }

        // Update redemption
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
              detectionMethod: 'alchemy-enhanced-api',
            },
          },
        });

        // Update token balances (same logic as before)
        const amount = redemption.cryptoAmount.toNumber();
        const chainId = redemption.chainId;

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
            actualBalance: { decrement: amount },
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // Update per-chain balance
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
            actualBalance: { decrement: amount },
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // Create ledger entry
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
            description: `Redemption detected via Alchemy: ${amount} sGHS`,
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
          `✅ Updated redemption ${redemptionId} to PENDING via Alchemy`,
        );
      });
    } catch (error) {
      this.logger.error(`Error updating redemption ${redemptionId}:`, error);
      throw error;
    }
  }

  /**
   * Manual check for a specific redemption (for API endpoints)
   */
  async checkRedemptionManually(redemptionId: string): Promise<{
    found: boolean;
    txHash?: string;
    blockNumber?: number;
  }> {
    if (!this.alchemyApiKey) {
      throw new Error('Alchemy API key not configured');
    }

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

    if (!redemption || redemption.status !== 'AWAITING_SGHS') {
      return { found: false };
    }

    const chainId = redemption.chainId;
    const alchemyNetwork = this.ALCHEMY_NETWORKS[chainId];
    if (!alchemyNetwork) {
      throw new Error(`Alchemy network not configured for chain ${chainId}`);
    }

    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      throw new Error(
        `No active burn wallet found for chain ${chainId}. Please configure a burn wallet for this chain.`,
      );
    }

    const userWalletAddress = redemption.wallet.address.toLowerCase();
    const burnWalletAddressLower = burnWalletAddress.toLowerCase();
    const expectedAmount = redemption.cryptoAmount.toNumber();

    // Get transfers from last 1000 blocks
    const currentBlock = this.BLOCK_TRACKER.get(chainId) || 0;
    const fromBlock = Math.max(0, currentBlock - 1000);

    const transfers = await this.getAssetTransfers(
      alchemyNetwork,
      burnWalletAddressLower,
      fromBlock,
    );

    const tolerance = 0.01;
    const matchingTransfer = transfers.find((t) => {
      const from = t.from?.toLowerCase();
      const value = t.value || 0;
      const to = t.to?.toLowerCase();
      return (
        from === userWalletAddress &&
        to === burnWalletAddressLower &&
        Math.abs(value - expectedAmount) <= tolerance
      );
    });

    if (matchingTransfer) {
      const txHash = matchingTransfer.hash;
      const blockNumber = parseInt(matchingTransfer.blockNum || '0', 16);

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

    return { found: false };
  }
}
