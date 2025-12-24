import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { KycTier } from '@shared-prisma';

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
      singleTransaction: Number(limits?.singleTransaction) || 0,
      dailyTransaction: Number(limits?.dailyTransaction) || 0,
      monthlyTransaction: Number(limits?.monthlyTransaction) || 0,
      singleMint: Number(limits?.singleMint) || 0,
      dailyMint: Number(limits?.dailyMint) || 0,
      monthlyMint: Number(limits?.monthlyMint) || 0,
      singleRedemption: Number(limits?.singleRedemption) || 0,
      dailyRedemption: Number(limits?.dailyRedemption) || 0,
      monthlyRedemption: Number(limits?.monthlyRedemption) || 0,
    };
  }

  /**
   * Get user's current limits
   */
  async getUserLimits(userId: string) {
    // Initialize with tier defaults
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        kycTier: true,
        kycTierLimit: true,
        kycStatus: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if limits exist
    const limitsTracking = await this.prisma.transactionLimits.findUnique({
      where: { userId },
    });

    if (!limitsTracking) {
      if (!user || !user.kycTier) {
        throw new Error('User not found');
      }

      if (user.kycStatus !== 'VERIFIED') {
        throw new Error('User KYC not verified');
      }
      return this.initializeLimits(userId, user.kycTier);
    }

    const limitsAssigned = user.kycTierLimit;

    return {
      // Kyc limits
      singleMintLimit: Number(limitsAssigned?.singleMint) || 0,
      dailyMintLimit: Number(limitsAssigned?.dailyMint) || 0,
      monthlyMintLimit: Number(limitsAssigned?.monthlyMint) || 0,
      singleRedemptionLimit: Number(limitsAssigned?.singleRedemption) || 0,
      dailyRedemptionLimit: Number(limitsAssigned?.dailyRedemption) || 0,
      monthlyRedemptionLimit: Number(limitsAssigned?.monthlyRedemption) || 0,

      minimumDepositLimit: Number(limitsAssigned?.minimumDeposit) || 0,

      // Used amounts
      dailyMintUsed: Number(limitsTracking.dailyMinted) || 0,
      monthlyMintUsed: Number(limitsTracking.monthlyMinted) || 0,
      dailyRedemptionUsed: Number(limitsTracking.dailyRedeemed) || 0,
      monthlyRedemptionUsed: Number(limitsTracking.monthlyRedeemed) || 0,

      // Remaining amounts
      dailyMintRemaining:
        (Number(limitsAssigned?.dailyMint) || 0) -
        (Number(limitsTracking.dailyMinted) || 0),
      monthlyMintRemaining:
        (Number(limitsAssigned?.monthlyMint) || 0) -
        (Number(limitsTracking.monthlyMinted) || 0),
      dailyRedemptionRemaining:
        (Number(limitsAssigned?.dailyRedemption) || 0) -
        (Number(limitsTracking.dailyRedeemed) || 0),
      monthlyRedemptionRemaining:
        (Number(limitsAssigned?.monthlyRedemption) || 0) -
        (Number(limitsTracking.monthlyRedeemed) || 0),
    };
  }
}
