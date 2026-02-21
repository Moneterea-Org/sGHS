import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { TransactionStatus } from '@prisma/client';

@Injectable()
export class ReconciliationService {
  private readonly logger = new Logger(ReconciliationService.name);
  private readonly SUPPLY_DRIFT_THRESHOLD = 0.01;
  private readonly INDEXER_LAG_THRESHOLD_BLOCKS = 20;
  private readonly LIVE_CHAIN_ABI = [
    'function totalSupply() view returns (uint256)',
  ];

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR) // Every hour
  async runScheduledReconciliation(): Promise<void> {
    this.logger.log('Running scheduled reconciliation...');
    await this.runReconciliation();
  }

  async runReconciliation(): Promise<void> {
    const activeChains = await this.prisma.chainConfiguration.findMany({
      where: { isActive: true },
      select: { chainId: true, name: true },
      orderBy: { chainId: 'asc' },
    });

    if (activeChains.length === 0) {
      this.logger.warn('No active chains found for reconciliation');
      return;
    }

    await Promise.all(
      activeChains.map((chain) =>
        this.reconcileChain(chain.chainId, chain.name),
      ),
    );
  }

  private async reconcileChain(
    chainId: string,
    chainName: string,
  ): Promise<void> {
    try {
      const liveState = await this.getLiveSupplyAndHead(chainId);
      if (!liveState) {
        await this.recordReconciliationRun({
          chainId,
          checkType: 'SUPPLY',
          status: 'FAILED',
          resolutionNote: 'Missing RPC URL or contract address',
          metadata: { chainName },
        });
        return;
      }

      const [mintTotal, burnTotal] = await Promise.all([
        this.prisma.tokenTransaction.aggregate({
          where: { chainId, type: 'MINT', status: 'COMPLETED' },
          _sum: { amount: true },
        }),
        this.prisma.tokenTransaction.aggregate({
          where: { chainId, type: 'BURN', status: 'COMPLETED' },
          _sum: { amount: true },
        }),
      ]);
      const mintedValue = mintTotal._sum?.amount?.toNumber() ?? 0;
      const burnedValue = burnTotal._sum?.amount?.toNumber() ?? 0;
      const dbSupply = mintedValue - burnedValue;

      const supplyDelta = liveState.supply - dbSupply;
      const supplyStatus =
        Math.abs(supplyDelta) <= this.SUPPLY_DRIFT_THRESHOLD
          ? 'MATCH'
          : 'MISMATCH';

      await this.recordReconciliationRun({
        chainId,
        checkType: 'SUPPLY',
        onchainValue: liveState.supply.toString(),
        offchainValue: dbSupply.toString(),
        delta: supplyDelta.toString(),
        status: supplyStatus,
        metadata: {
          chainName,
          contractAddress: liveState.contractAddress,
          indexedAtBlock: liveState.latestBlock,
        },
      });

      const latestIndexedBlockAggregate =
        await this.prisma.tokenTransaction.aggregate({
          where: {
            chainId,
            blockNumber: { not: null },
            status: { in: ['COMPLETED'] as TransactionStatus[] },
          },
          _max: { blockNumber: true },
        });

      const latestIndexedBlock =
        latestIndexedBlockAggregate._max?.blockNumber ?? 0;
      const blockLag = Math.max(0, liveState.latestBlock - latestIndexedBlock);
      const lagStatus =
        blockLag <= this.INDEXER_LAG_THRESHOLD_BLOCKS ? 'MATCH' : 'MISMATCH';

      await this.recordReconciliationRun({
        chainId,
        checkType: 'INDEXER_LAG',
        onchainValue: liveState.latestBlock.toString(),
        offchainValue: latestIndexedBlock.toString(),
        delta: blockLag.toString(),
        status: lagStatus,
        metadata: {
          chainName,
          lagThresholdBlocks: this.INDEXER_LAG_THRESHOLD_BLOCKS,
        },
      });
    } catch (error) {
      this.logger.error(
        `Reconciliation failed for chain ${chainId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      await this.recordReconciliationRun({
        chainId,
        checkType: 'SUPPLY',
        status: 'FAILED',
        resolutionNote:
          error instanceof Error
            ? error.message
            : 'Unknown reconciliation error',
        metadata: { chainName },
      });
    }
  }

  private async recordReconciliationRun(input: {
    chainId: string;
    checkType: 'SUPPLY' | 'INDEXER_LAG';
    status: 'MATCH' | 'MISMATCH' | 'HEALED' | 'FAILED';
    onchainValue?: string;
    offchainValue?: string;
    delta?: string;
    resolutionNote?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const metadataJson = input.metadata ? JSON.stringify(input.metadata) : null;

    await this.prisma.$executeRaw`
      INSERT INTO "reconciliation_runs" (
        "id",
        "chainId",
        "checkType",
        "onchainValue",
        "offchainValue",
        "delta",
        "status",
        "resolutionNote",
        "metadata",
        "createdAt",
        "updatedAt"
      ) VALUES (
        ${randomUUID()},
        ${input.chainId},
        CAST(${input.checkType} AS "ReconciliationCheckType"),
        ${input.onchainValue ?? null},
        ${input.offchainValue ?? null},
        ${input.delta ?? null},
        CAST(${input.status} AS "ReconciliationStatus"),
        ${input.resolutionNote ?? null},
        CAST(${metadataJson} AS jsonb),
        NOW(),
        NOW()
      )
    `;
  }

  private async getLiveSupplyAndHead(chainId: string): Promise<{
    supply: number;
    latestBlock: number;
    contractAddress: string;
  } | null> {
    const chain = await this.chainConfigService.getChain(chainId);
    const contractAddress =
      this.tokenConfigService.getSGHSConfig(chainId).contractAddress;

    if (!chain?.rpcUrl || !contractAddress) {
      return null;
    }

    const provider = new ethers.JsonRpcProvider(
      chain.rpcUrl,
      {
        name: chain.name,
        chainId: Number.parseInt(chainId, 10),
      },
      { staticNetwork: true },
    );

    const contract = new ethers.Contract(
      contractAddress,
      this.LIVE_CHAIN_ABI,
      provider,
    );

    const [totalSupplyRaw, latestBlock] = await Promise.all([
      contract.totalSupply() as Promise<bigint>,
      provider.getBlockNumber(),
    ]);

    const decimals = this.tokenConfigService.getSGHSConfig(chainId).decimals;
    const supply = Number(ethers.formatUnits(totalSupplyRaw, decimals));

    return {
      supply,
      latestBlock,
      contractAddress,
    };
  }

  async getReconciliationRuns(filters: {
    chainId?: string;
    checkType?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (filters.chainId) where.chainId = filters.chainId;
    if (filters.checkType) where.checkType = filters.checkType;
    if (filters.status) where.status = filters.status;

    const [runs, total] = await Promise.all([
      this.prisma.reconciliationRun.findMany({
        where,
        orderBy: { detectedAt: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.reconciliationRun.count({ where }),
    ]);

    // Enrich with chain names
    const chainsMap = new Map<string, string>();
    const uniqueChainIds = [...new Set(runs.map((r) => r.chainId))];

    for (const chainId of uniqueChainIds) {
      const chain = await this.prisma.chainConfiguration.findUnique({
        where: { chainId },
        select: { name: true },
      });
      if (chain) chainsMap.set(chainId, chain.name);
    }

    const enrichedRuns = runs.map((run) => ({
      ...run,
      chainName: chainsMap.get(run.chainId) || run.chainId,
    }));

    return {
      runs: enrichedRuns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getReconciliationStats() {
    const [total, byStatus, lastRun] = await Promise.all([
      this.prisma.reconciliationRun.count(),
      this.prisma.reconciliationRun.groupBy({
        by: ['status'],
        _count: true,
      }),
      this.prisma.reconciliationRun.findFirst({
        orderBy: { detectedAt: 'desc' },
        select: { detectedAt: true },
      }),
    ]);

    const statusCounts = byStatus.reduce(
      (acc, item) => {
        acc[item.status.toLowerCase() + 'Count'] = item._count;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      totalRuns: total,
      matchCount: statusCounts.matchCount || 0,
      mismatchCount: statusCounts.mismatchCount || 0,
      failedCount: statusCounts.failedCount || 0,
      healedCount: statusCounts.healedCount || 0,
      lastRunAt: lastRun?.detectedAt || null,
    };
  }
}
