import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { KycTier } from '@prisma/client';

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

      // Refetch user to get updated kycTierLimit
      const updatedUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          kycTierLimit: true,
        },
      });

      user.kycTierLimit = updatedUser?.kycTierLimit || null;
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
      console.log(`[LimitsService] User ${userId} has tier ${user.kycTier} but kycTierLimit relation is null. Fetching tier limits directly.`);
      const tierLimits = await this.getTierLimits(user.kycTier);
      console.log(`[LimitsService] Fetched tier limits for ${user.kycTier}:`, tierLimits);
      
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
      console.warn(`[LimitsService] User ${userId} has no kycTier set. Returning zero limits.`);
    } else {
      console.log(`[LimitsService] Using tier limits from relation for user ${userId}:`, {
        dailyMint: limitsAssigned.dailyMint,
        monthlyMint: limitsAssigned.monthlyMint,
      });
    }

    const dailyMintLimitValue = Number(limitsAssigned?.dailyMint) || 0;
    const monthlyMintLimitValue = Number(limitsAssigned?.monthlyMint) || 0;
    const dailyMintedValue = Number(limitsTracking.dailyMinted) || 0;
    const monthlyMintedValue = Number(limitsTracking.monthlyMinted) || 0;
    const dailyMintRemainingValue = Math.max(0, dailyMintLimitValue - dailyMintedValue);
    const monthlyMintRemainingValue = Math.max(0, monthlyMintLimitValue - monthlyMintedValue);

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

    console.log(`[LimitsService] Returning limits for user ${userId}:`, {
      tier: user.kycTier,
      dailyMintLimit: result.dailyMintLimit,
      dailyMintUsed: result.dailyMintUsed,
      dailyMintRemaining: result.dailyMintRemaining,
      monthlyMintLimit: result.monthlyMintLimit,
      monthlyMintUsed: result.monthlyMintUsed,
      monthlyMintRemaining: result.monthlyMintRemaining,
    });

    return result;
  }
}
