import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenBurnService } from 'src/blockchain-config/token-burn.service';
import axios, { AxiosInstance } from 'axios';

type AlchemyTransfer = {
  blockNum?: string;
  from?: string;
  to?: string;
  value?: number;
  hash?: string;
  [key: string]: unknown;
};

@Injectable()
export class AlchemyRedemptionMonitorService {
  private readonly logger = new Logger(AlchemyRedemptionMonitorService.name);

  private alchemyApiKey: string;

  private readonly alchemyClient: AxiosInstance;
  private readonly PROCESSING_REDEMPTIONS = new Set<string>();
  private readonly BLOCK_TRACKER = new Map<string, number>();

  private readonly ALCHEMY_NETWORKS: Record<string, string> = {
    '1': 'eth-mainnet',
    '11155111': 'eth-sepolia',
    '137': 'polygon-mainnet',
    '80001': 'polygon-mumbai',
    '42161': 'arb-mainnet',
    '421614': 'arb-sepolia',
    '10': 'opt-mainnet',
    '11155420': 'opt-sepolia',
    '8453': 'base-mainnet',
    '84532': 'base-sepolia',
    // BSC (56 / 97) is NOT supported by Alchemy — use RedemptionMonitorService for those.
  };

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenBurnService: TokenBurnService,
  ) {
    const apiKey = this.configService.get<string>('ALCHEMY_API_KEY') ?? '';

    if (
      !apiKey ||
      apiKey.includes('your-alchemy-api-key') ||
      apiKey.length < 10
    ) {
      this.logger.warn(
        'ALCHEMY_API_KEY not configured or invalid. Alchemy monitoring will be ' +
          'disabled. Please set a valid Alchemy API key in your environment variables.',
      );
      this.alchemyApiKey = '';
    } else {
      this.alchemyApiKey = apiKey;
    }

    this.alchemyClient = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  @Cron(CronExpression.EVERY_30_SECONDS) // Every 30 seconds
  async checkPendingRedemptions(): Promise<void> {
    if (!this.alchemyApiKey || this.alchemyApiKey.length < 10) {
      return;
    }

    try {
      const pendingRedemptions = await this.prisma.redeemTransaction.findMany({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        include: {
          wallet: { select: { address: true } },
          user: { select: { id: true, email: true } },
        },
        take: 50,
      });

      if (pendingRedemptions.length === 0) {
        return;
      }

      const redemptionsByChain = new Map<string, typeof pendingRedemptions>();
      for (const redemption of pendingRedemptions) {
        const chainId = redemption.chainId;
        if (!redemptionsByChain.has(chainId)) {
          redemptionsByChain.set(chainId, []);
        }
        redemptionsByChain.get(chainId)!.push(redemption);
      }

      await Promise.all(
        Array.from(redemptionsByChain.entries()).map(([chainId, redemptions]) =>
          this.checkRedemptionsForChain(chainId, redemptions),
        ),
      );
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: unknown }).code === 'P1001'
      ) {
        this.logger.warn(
          'Cannot connect to database. Will retry in next cycle.',
        );
        return;
      }

      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        ((error as { code: unknown }).code === 'P2021' ||
          ('message' in error &&
            typeof (error as { message: unknown }).message === 'string' &&
            (error as { message: string }).message.includes('does not exist')))
      ) {
        this.logger.warn(
          'RedeemTransaction table does not exist. ' +
            'Please run database migrations: npx prisma migrate deploy',
        );
        return;
      }

      this.logger.error('Error in Alchemy redemption check:', error);
    }
  }

  private async checkRedemptionsForChain(
    chainId: string,
    redemptions: Array<{
      id: string;
      wallet: { address: string };
      cryptoAmount: { toNumber: () => number };
      user: { id: string; email: string };
      chainId: string;
      status: string;
    }>,
  ): Promise<void> {
    const alchemyNetwork = this.ALCHEMY_NETWORKS[chainId];
    if (!alchemyNetwork) {
      // Chain not supported by Alchemy (e.g. BSC). Skip silently.
      return;
    }

    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      this.logger.warn(
        `No active burn wallet found for chain ${chainId}. ` +
          'Please configure a burn wallet for this chain.',
      );
      return;
    }

    const burnWalletAddressLower = burnWalletAddress.toLowerCase();

    try {
      const lastCheckedBlock = this.BLOCK_TRACKER.get(chainId) ?? 0;

      const transfers = await this.getAssetTransfers(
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

      for (const transfer of transfers) {
        await this.processTransfer(transfer, redemptions, chainId);
      }

      const latestBlock = Math.max(
        ...transfers.map((t) => parseInt(t.blockNum ?? '0', 16)),
      );

      this.BLOCK_TRACKER.set(chainId, latestBlock + 1);
    } catch (error) {
      this.logger.error(
        `Error checking redemptions for chain ${chainId}:`,
        error,
      );
    }
  }

  private async getAssetTransfers(
    network: string,
    toAddress: string,
    fromBlock: number = 0,
  ): Promise<AlchemyTransfer[]> {
    const url = `https://${network}.g.alchemy.com/v2/${this.alchemyApiKey}`;

    try {
      const response = await this.alchemyClient.post(url, {
        id: 1,
        jsonrpc: '2.0',
        method: 'alchemy_getAssetTransfers',
        params: [
          {
            fromBlock: fromBlock > 0 ? `0x${fromBlock.toString(16)}` : '0x0',
            toBlock: 'latest',
            toAddress,
            category: ['erc20'],
            withMetadata: true,
            excludeZeroValue: true,
            maxCount: 1000,
          },
        ],
      });

      const data = response.data as {
        result?: { transfers?: AlchemyTransfer[] };
      };

      if (data?.result?.transfers) {
        return data.result.transfers;
      }

      return [];
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { status?: number };
        message?: string;
      };

      if (axiosError.response?.status === 401) {
        this.logger.error(
          'Alchemy API authentication failed (401). ' +
            'Please check your ALCHEMY_API_KEY. Alchemy monitoring will be disabled.',
        );
        this.alchemyApiKey = '';
        return [];
      }

      if (axiosError.response?.status === 429) {
        this.logger.warn('Alchemy rate limit hit, will retry on next cycle');
        return [];
      }

      this.logger.error('Error calling Alchemy getAssetTransfers:', error);
      return [];
    }
  }

  private async processTransfer(
    transfer: AlchemyTransfer,
    redemptions: Array<{
      id: string;
      wallet: { address: string };
      cryptoAmount: { toNumber: () => number };
      user: { id: string; email: string };
      chainId: string;
      status: string;
    }>,
    chainId: string,
  ): Promise<void> {
    void chainId;

    try {
      const fromAddress = transfer.from?.toLowerCase();
      const toAddress = transfer.to?.toLowerCase();
      const value = transfer.value ?? 0;
      const txHash = transfer.hash;
      const blockNumber = parseInt(transfer.blockNum ?? '0', 16);

      if (!fromAddress || !toAddress || !txHash || value === 0) {
        return;
      }

      const tolerance = 0.01;
      const matchingRedemption = redemptions.find((r) => {
        const userWalletAddress: string = r.wallet.address.toLowerCase();
        const expectedAmount: number = r.cryptoAmount.toNumber();

        if (fromAddress !== userWalletAddress) {
          return false;
        }

        return Math.abs(value - expectedAmount) <= tolerance;
      });

      if (!matchingRedemption) {
        return;
      }

      const redemptionId = matchingRedemption.id;

      if (this.PROCESSING_REDEMPTIONS.has(redemptionId)) {
        return;
      }

      const existing = await this.prisma.redeemTransaction.findFirst({
        where: { userTxHash: txHash },
      });

      if (existing) {
        return;
      }

      this.PROCESSING_REDEMPTIONS.add(redemptionId);

      this.logger.log(
        `Found matching transfer for redemption ${redemptionId}: ${txHash}`,
      );

      try {
        await this.updateRedemptionToPending(
          redemptionId,
          txHash,
          blockNumber,
          matchingRedemption.user.id,
        );
      } finally {
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
      }
    } catch (error) {
      this.logger.error('Error processing transfer:', error);
    }
  }

  private async updateRedemptionToPending(
    redemptionId: string,
    txHash: string,
    blockNumber: number,
    userId: string,
  ): Promise<void> {
    void userId;

    try {
      await this.prisma.$transaction(async (tx) => {
        const redemption = await tx.redeemTransaction.findUnique({
          where: { id: redemptionId },
        });

        if (!redemption || redemption.status !== 'AWAITING_SGHS') {
          return;
        }

        await tx.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            status: 'SGHS_RECEIVED',
            userTxHash: txHash,
            userTxBlockNumber: blockNumber,
            receivedAt: new Date(),
            userTxConfirmedAt: new Date(),
            metadata: {
              ...((redemption.metadata as Record<string, unknown>) ?? {}),
              detectedAt: new Date().toISOString(),
              detectionMethod: 'alchemy-enhanced-api',
            },
          },
        });

        await tx.burnWallet.updateMany({
          where: { chainId: redemption.chainId },
          data: {
            totalReceived: { increment: redemption.cryptoAmount.toNumber() },
            lastUsedAt: new Date(),
          },
        });

        this.logger.log(
          `Updated redemption ${redemptionId} to SGHS_RECEIVED via Alchemy`,
        );
      });
    } catch (error) {
      this.logger.error(`Error updating redemption ${redemptionId}:`, error);
      throw error;
    }
  }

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
        wallet: { select: { address: true } },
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
        `No active burn wallet found for chain ${chainId}. ` +
          'Please configure a burn wallet for this chain.',
      );
    }

    const userWalletAddress = redemption.wallet.address.toLowerCase();
    const burnWalletAddressLower = burnWalletAddress.toLowerCase();
    const expectedAmount = redemption.cryptoAmount.toNumber();

    const fromBlock = this.BLOCK_TRACKER.get(chainId) ?? 0;

    const transfers = await this.getAssetTransfers(
      alchemyNetwork,
      burnWalletAddressLower,
      fromBlock,
    );

    const tolerance = 0.01;
    const matchingTransfer = transfers.find((t) => {
      const from = t.from?.toLowerCase();
      const value = t.value ?? 0;
      const to = t.to?.toLowerCase();
      return (
        from === userWalletAddress &&
        to === burnWalletAddressLower &&
        Math.abs(value - expectedAmount) <= tolerance
      );
    });

    if (matchingTransfer) {
      const txHash = matchingTransfer.hash as string;
      const blockNumber = parseInt(matchingTransfer.blockNum ?? '0', 16);

      await this.updateRedemptionToPending(
        redemptionId,
        txHash,
        blockNumber,
        redemption.userId,
      );

      return { found: true, txHash, blockNumber };
    }

    return { found: false };
  }
}
