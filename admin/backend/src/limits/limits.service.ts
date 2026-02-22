import { Injectable } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from 'src/prisma/prisma.service';
import { KycTier, KycTierLimit } from '@prisma/client';

@Injectable()
export class LimitsService {
  constructor(private readonly prisma: PrismaService) {}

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
   * Update tier limits configuration
   */
  async updateTierLimits(tier: KycTier, data: Partial<KycTierLimit>) {
    const existing = await this.prisma.kycTierLimit.findFirst({
      where: { tier, isActive: true },
    });

    // Only allow valid fields that exist in the schema
    const validFields: Partial<KycTierLimit> = {};
    if (data.minimumDeposit !== undefined)
      validFields.minimumDeposit = data.minimumDeposit;
    if (data.singleMint !== undefined) validFields.singleMint = data.singleMint;
    if (data.dailyMint !== undefined) validFields.dailyMint = data.dailyMint;
    if (data.monthlyMint !== undefined)
      validFields.monthlyMint = data.monthlyMint;
    if (data.singleRedemption !== undefined)
      validFields.singleRedemption = data.singleRedemption;
    if (data.dailyRedemption !== undefined)
      validFields.dailyRedemption = data.dailyRedemption;
    if (data.monthlyRedemption !== undefined)
      validFields.monthlyRedemption = data.monthlyRedemption;
    if (data.isActive !== undefined) validFields.isActive = data.isActive;

    if (!existing) {
      // Create new record if none exists
      return this.prisma.kycTierLimit.create({
        data: {
          tier,
          isActive: true,
          minimumDeposit: new Decimal(validFields.minimumDeposit ?? 0),
          singleMint: new Decimal(validFields.singleMint ?? 0),
          dailyMint: new Decimal(validFields.dailyMint ?? 0),
          monthlyMint: new Decimal(validFields.monthlyMint ?? 0),
          singleRedemption: new Decimal(validFields.singleRedemption ?? 0),
          dailyRedemption: new Decimal(validFields.dailyRedemption ?? 0),
          monthlyRedemption: new Decimal(validFields.monthlyRedemption ?? 0),
        },
      });
    }

    return this.prisma.kycTierLimit.update({
      where: { id: existing.id },
      data: validFields,
    });
  }

  /**
   * Get all tier limits from database (optimized single query)
   */
  async getAllTierLimits() {
    const allTiers: KycTier[] = [
      'TIER_1',
      'TIER_2',
      'TIER_3',
      'TIER_4',
      'TIER_5',
      'TIER_6',
      'TIER_7',
      'TIER_8',
      'TIER_9',
      'TIER_10',
    ];

    // Single database query to fetch all active tier limits
    const limits = await this.prisma.kycTierLimit.findMany({
      where: {
        tier: { in: allTiers },
        isActive: true,
      },
    });

    // Create a map for quick lookup
    const limitsMap = new Map(limits.map((l) => [l.tier, l]));

    // Return all tiers, using database values or defaults
    return allTiers.map((tier) => {
      const limit = limitsMap.get(tier);
      return {
        id: limit?.id || '',
        tier: limit?.tier || tier,
        minimumDeposit: Number(limit?.minimumDeposit) || 0,
        singleMint: Number(limit?.singleMint) || 0,
        dailyMint: Number(limit?.dailyMint) || 0,
        monthlyMint: Number(limit?.monthlyMint) || 0,
        singleRedemption: Number(limit?.singleRedemption) || 0,
        dailyRedemption: Number(limit?.dailyRedemption) || 0,
        monthlyRedemption: Number(limit?.monthlyRedemption) || 0,
      };
    });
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

    if (!limits) {
      return {
        id: '',
        tier,
        minimumDeposit: 0,
        singleMint: 0,
        dailyMint: 0,
        monthlyMint: 0,
        singleRedemption: 0,
        dailyRedemption: 0,
        monthlyRedemption: 0,
      };
    }

    return {
      id: limits.id,
      tier: limits.tier,
      minimumDeposit: Number(limits.minimumDeposit) || 0,
      singleMint: Number(limits.singleMint) || 0,
      dailyMint: Number(limits.dailyMint) || 0,
      monthlyMint: Number(limits.monthlyMint) || 0,
      singleRedemption: Number(limits.singleRedemption) || 0,
      dailyRedemption: Number(limits.dailyRedemption) || 0,
      monthlyRedemption: Number(limits.monthlyRedemption) || 0,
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
            singleRedemption: true,
            dailyRedemption: true,
            monthlyRedemption: true,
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
        singleRedemptionLimit: 0,
        dailyRedemptionLimit: 0,
        monthlyRedemptionLimit: 0,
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
              singleRedemption: true,
              dailyRedemption: true,
              monthlyRedemption: true,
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

      // Convert to the format expected by the relation with proper Decimal conversion
      limitsAssigned = {
        isActive: true,
        singleMint: new Decimal(tierLimits.singleMint),
        dailyMint: new Decimal(tierLimits.dailyMint),
        monthlyMint: new Decimal(tierLimits.monthlyMint),
        singleRedemption: new Decimal(tierLimits.singleRedemption),
        dailyRedemption: new Decimal(tierLimits.dailyRedemption),
        monthlyRedemption: new Decimal(tierLimits.monthlyRedemption),
        minimumDeposit: new Decimal(tierLimits.minimumDeposit),
      };
    } else if (!limitsAssigned) {
      console.warn(
        `[LimitsService] User ${userId} has no kycTier set. Returning zero limits.`,
      );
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
      singleRedemptionLimit: Number(limitsAssigned?.singleRedemption) || 0,
      dailyRedemptionLimit: Number(limitsAssigned?.dailyRedemption) || 0,
      monthlyRedemptionLimit: Number(limitsAssigned?.monthlyRedemption) || 0,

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
