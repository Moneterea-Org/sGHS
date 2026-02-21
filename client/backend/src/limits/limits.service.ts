import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { KycTier, RedeemStatus } from '@prisma/client';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';

export interface PerChainRedemptionLimit {
  chainId: string;
  chainName: string;
  minted: number;
  redeemed: number;
  available: number;
  dailyLimit: number;
  dailyRemaining: number;
}

@Injectable()
export class LimitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
  ) {}

  /**
   * Initialize limits for new user based on KYC tier
   */
  async initializeLimits(userId: string, kycTier: KycTier, tx?: PrismaService) {
    const prisma: PrismaService = tx ?? this.prisma;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const tierDefaults = await this.getTierLimits(kycTier);

    // Update user kycTier if not set
    await prisma.user.update({
      where: { id: userId },
      data: {
        kycTier,
      },
    });

    if (user.type === 'BUSINESS') {
      // Also update business profile if applicable
      await prisma.businessProfile.updateMany({
        where: { userId },
        data: {
          kycTier,
        },
      });
    }
    return tierDefaults;
  }

  /**
   * Get active tier limits from database
   */
  async getTierLimits(tier: KycTier) {
    const limits = await this.prisma.kycTierLimit.findFirst({
      where: {
        tier,
        isActive: true,
      },
    });

    return {
      id: limits?.id,
      tier: limits?.tier || tier,
      singleMint: Number(limits?.singleMint) || 0,
      dailyMint: Number(limits?.dailyMint) || 0,
      monthlyMint: Number(limits?.monthlyMint) || 0,
      minimumDeposit: Number(limits?.minimumDeposit) || 0,
      singleRedemption: Number(limits?.singleRedemption) || 0,
      dailyRedemption: Number(limits?.dailyRedemption) || 0,
      monthlyRedemption: Number(limits?.monthlyRedemption) || 0,
    };
  }

  /**
   * Get per-chain redemption availability
   * Calculates: Available = MIN(tier limit, minted on chain - redeemed on chain)
   */
  async getPerChainRedemptionLimits(
    userId: string,
  ): Promise<PerChainRedemptionLimit[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        kycTier: true,
        kycTierLimit: {
          select: {
            singleRedemption: true,
            dailyRedemption: true,
          },
        },
      },
    });

    if (!user?.kycTier || !user.kycTierLimit) {
      return [];
    }

    const dailyLimit = Number(user.kycTierLimit.dailyRedemption) || 0;

    console.log(`[PerChainLimits] User: ${userId}, DailyLimit: ${dailyLimit}`);

    // Get all chains that have activity - include more statuses
    const [mintTransactions, redeemTransactions, chains] = await Promise.all([
      // Total minted per chain (from token transactions - MINT type)
      this.prisma.tokenTransaction.groupBy({
        by: ['chainId'],
        where: {
          userId,
          type: 'MINT',
          status: 'COMPLETED',
        },
        _sum: {
          amount: true,
        },
      }),
      // Total redeemed per chain (include all non-failed statuses)
      this.prisma.redeemTransaction.groupBy({
        by: ['chainId'],
        where: {
          userId,
          status: {
            in: ['COMPLETED'],
          },
        },
        _sum: {
          cryptoAmount: true,
        },
      }),
      // Get all active chains
      this.chainConfigService.getAllChains(),
    ]);

    // Create a map of chain IDs to names
    const chainNameMap = new Map(chains.map((c) => [c.chainId, c.name]));

    // Get all unique chain IDs (from both mints and redemptions)
    const allChainIds = new Set([
      ...mintTransactions.map((m) => m.chainId),
      ...redeemTransactions.map((r) => r.chainId),
    ]);

    // Build result for all chains with activity
    const result: PerChainRedemptionLimit[] = [];

    for (const chainId of allChainIds) {
      const mintTx = mintTransactions.find((m) => m.chainId === chainId);
      const redeemTx = redeemTransactions.find((r) => r.chainId === chainId);

      const minted = Number(mintTx?._sum?.amount) || 0;
      const redeemed = Number(redeemTx?._sum?.cryptoAmount) || 0;

      // Available = MIN(daily limit, max(0, minted - redeemed))
      // User can only redeem what they've minted, capped by daily limit
      const netAvailable = Math.max(0, minted - redeemed);
      const available = Math.min(dailyLimit, netAvailable);

      result.push({
        chainId,
        chainName: chainNameMap.get(chainId) || chainId,
        minted,
        redeemed,
        available,
        dailyLimit,
        dailyRemaining: available,
      });
    }

    // Sort by chain name
    result.sort((a, b) => a.chainName.localeCompare(b.chainName));

    return result;
  }

  /**
   * Get user's redemption availability for a specific chain
   */
  async getChainRedemptionLimit(
    userId: string,
    chainId: string,
  ): Promise<{
    available: number;
    minted: number;
    redeemed: number;
    dailyLimit: number;
    dailyRemaining: number;
  }> {
    const perChainLimits = await this.getPerChainRedemptionLimits(userId);
    const chainLimit = perChainLimits.find((c) => c.chainId === chainId);

    if (!chainLimit) {
      // No activity on this chain yet - use tier limits
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          kycTierLimit: {
            select: {
              dailyRedemption: true,
            },
          },
        },
      });

      const dailyLimit = Number(user?.kycTierLimit?.dailyRedemption) || 0;

      return {
        available: dailyLimit,
        minted: 0,
        redeemed: 0,
        dailyLimit,
        dailyRemaining: dailyLimit,
      };
    }

    return {
      available: chainLimit.available,
      minted: chainLimit.minted,
      redeemed: chainLimit.redeemed,
      dailyLimit: chainLimit.dailyLimit,
      dailyRemaining: chainLimit.dailyRemaining,
    };
  }

  /**
   * Get user's current limits
   */
  async getUserLimits(userId: string) {
    // Get user with KYC tier and assigned limits
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        kycTier: true,
        kycTierLimit: {
          select: {
            singleMint: true,
            dailyMint: true,
            monthlyMint: true,
            minimumSingleMint: true,
            singleRedemption: true,
            dailyRedemption: true,
            monthlyRedemption: true,
            minimumSingleRedemption: true,
            minimumDeposit: true,
            isActive: true,
          },
        },
        kycStatus: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Return zero limits if KYC tier not set or not verified
    if (!user.kycTier || user.kycStatus !== 'VERIFIED') {
      return {
        singleMintLimit: 0,
        dailyMintLimit: 0,
        monthlyMintLimit: 0,
        minimumSingleMint: 0,
        singleRedemptionLimit: 0,
        dailyRedemptionLimit: 0,
        monthlyRedemptionLimit: 0,
        minimumSingleRedemption: 0,
        minimumDeposit: 0,
        dailyMintUsed: 0,
        monthlyMintUsed: 0,
        dailyRedemptionUsed: 0,
        monthlyRedemptionUsed: 0,
        dailyMintRemaining: 0,
        monthlyMintRemaining: 0,
        dailyRedemptionRemaining: 0,
        monthlyRedemptionRemaining: 0,
      };
    }

    // Check if transaction limits tracking exists
    let limitsTracking = await this.prisma.transactionLimits.findUnique({
      where: { userId },
    });

    // If no tracking record exists, initialize limits
    if (!limitsTracking) {
      await this.initializeLimits(userId, user.kycTier);

      // Create transaction limits tracking record
      limitsTracking = await this.prisma.transactionLimits.create({
        data: {
          userId,
          dailyMinted: 0,
          monthlyMinted: 0,
          dailyRedeemed: 0,
          monthlyRedeemed: 0,
        },
      });

      // Refetch user to get updated kycTierLimit (same fields as original query)
      const updatedUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          kycTierLimit: {
            select: {
              singleMint: true,
              dailyMint: true,
              monthlyMint: true,
              minimumSingleMint: true,
              singleRedemption: true,
              dailyRedemption: true,
              monthlyRedemption: true,
              minimumSingleRedemption: true,
              minimumDeposit: true,
              isActive: true,
            },
          },
        },
      });

      if (updatedUser?.kycTierLimit) {
        user.kycTierLimit = updatedUser.kycTierLimit;
      }
    }

    // CRITICAL: Check and reset limits if needed BEFORE calculating remaining
    if (limitsTracking) {
      const now = new Date();
      const needsDailyReset =
        now.getTime() - limitsTracking.lastDailyReset.getTime() >
        24 * 60 * 60 * 1000;
      const needsMonthlyReset =
        now.getMonth() !== limitsTracking.lastMonthlyReset.getMonth() ||
        now.getFullYear() !== limitsTracking.lastMonthlyReset.getFullYear();

      if (needsDailyReset || needsMonthlyReset) {
        limitsTracking = await this.prisma.transactionLimits.update({
          where: { userId },
          data: {
            ...(needsDailyReset && {
              dailyMinted: 0,
              dailyRedeemed: 0,
              dailyTransactionCount: 0,
              lastDailyReset: now,
            }),
            ...(needsMonthlyReset && {
              monthlyMinted: 0,
              monthlyRedeemed: 0,
              monthlyTransactionCount: 0,
              lastMonthlyReset: now,
            }),
          },
        });
      }
    }

    // Get tier limits - use relation if available, otherwise fetch directly
    let limitsAssigned = user.kycTierLimit;

    // If relation is null, fetch tier limits directly from database
    if (!limitsAssigned && user.kycTier) {
      const tierLimits = await this.getTierLimits(user.kycTier);

      // Convert to the format expected by the relation
      limitsAssigned = {
        singleMint: tierLimits.singleMint,
        dailyMint: tierLimits.dailyMint,
        monthlyMint: tierLimits.monthlyMint,
        singleRedemption: tierLimits.singleRedemption,
        dailyRedemption: tierLimits.dailyRedemption,
        monthlyRedemption: tierLimits.monthlyRedemption,
        minimumDeposit: tierLimits.minimumDeposit,
      } as any;
    } else if (!limitsAssigned) {
      console.warn(
        `[LimitsService] User ${userId} has no kycTier set. Returning zero limits.`,
      );
    } else {
    }

    const dailyMintLimitValue = Number(limitsAssigned?.dailyMint) || 0;
    const monthlyMintLimitValue = Number(limitsAssigned?.monthlyMint) || 0;
    const dailyMintedValue = Number(limitsTracking.dailyMinted) || 0;
    const monthlyMintedValue = Number(limitsTracking.monthlyMinted) || 0;
    const dailyMintRemainingValue = Math.max(
      0,
      dailyMintLimitValue - dailyMintedValue,
    );
    const monthlyMintRemainingValue = Math.max(
      0,
      monthlyMintLimitValue - monthlyMintedValue,
    );

    const result = {
      // Kyc limits
      singleMintLimit: Number(limitsAssigned?.singleMint) || 0,
      dailyMintLimit: dailyMintLimitValue,
      monthlyMintLimit: monthlyMintLimitValue,
      minimumSingleMint: Number(limitsAssigned?.minimumSingleMint) || 10,
      singleRedemptionLimit: Number(limitsAssigned?.singleRedemption) || 0,
      dailyRedemptionLimit: Number(limitsAssigned?.dailyRedemption) || 0,
      monthlyRedemptionLimit: Number(limitsAssigned?.monthlyRedemption) || 0,
      minimumSingleRedemption:
        Number(limitsAssigned?.minimumSingleRedemption) || 10,

      minimumDeposit: Number(limitsAssigned?.minimumDeposit) || 0,

      // Used amounts
      dailyMintUsed: dailyMintedValue,
      monthlyMintUsed: monthlyMintedValue,
      dailyRedemptionUsed: Number(limitsTracking.dailyRedeemed) || 0,
      monthlyRedemptionUsed: Number(limitsTracking.monthlyRedeemed) || 0,

      // Remaining amounts
      dailyMintRemaining: dailyMintRemainingValue,
      monthlyMintRemaining: monthlyMintRemainingValue,
      dailyRedemptionRemaining:
        (Number(limitsAssigned?.dailyRedemption) || 0) -
        (Number(limitsTracking.dailyRedeemed) || 0),
      monthlyRedemptionRemaining:
        (Number(limitsAssigned?.monthlyRedemption) || 0) -
        (Number(limitsTracking.monthlyRedeemed) || 0),
    };

    return result;
  }
}
