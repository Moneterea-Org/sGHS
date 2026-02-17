import { Injectable } from '@nestjs/common';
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
   * Set custom limits for a user
   */
  // async setCustomLimits(
  //   userId: string,
  //   customLimits: {
  //     singleMint?: number;
  //     dailyMint?: number;
  //     monthlyMint?: number;
  //     singleTransaction?: number;
  //     dailyTransaction?: number;
  //     monthlyTransaction?: number;
  //     singleRedemption?: number;
  //     dailyRedemption?: number;
  //     monthlyRedemption?: number;
  //   },
  //   staffId: string,
  //   reason: string,
  //   expiresAt?: Date,
  // ) {
  //   const updateData: Partial<{
  //     limitsType: LimitsType;
  //     basedOnKycTier: boolean;
  //     customReason: string;
  //     setBy: string;
  //     setAt: Date;
  //     expiresAt: Date;
  //     singleMintLimit: number;
  //     dailyMintLimit: number;
  //     monthlyMintLimit: number;
  //     singleTransactionLimit: number;
  //     dailyTransactionLimit: number;
  //     monthlyTransactionLimit: number;
  //     singleRedemptionLimit: number;
  //     dailyRedemptionLimit: number;
  //     monthlyRedemptionLimit: number;
  //   }> = {
  //     limitsType: 'CUSTOM',
  //     basedOnKycTier: false,
  //     customReason: reason,
  //     setBy: staffId,
  //     setAt: new Date(),
  //   };

  //   // Only update provided limits
  //   if (customLimits.singleMint)
  //     updateData.singleMintLimit = customLimits.singleMint;
  //   if (customLimits.dailyMint)
  //     updateData.dailyMintLimit = customLimits.dailyMint;
  //   if (customLimits.monthlyMint)
  //     updateData.monthlyMintLimit = customLimits.monthlyMint;
  //   if (customLimits.singleTransaction)
  //     updateData.singleTransactionLimit = customLimits.singleTransaction;
  //   if (customLimits.dailyTransaction)
  //     updateData.dailyTransactionLimit = customLimits.dailyTransaction;
  //   if (customLimits.monthlyTransaction)
  //     updateData.monthlyTransactionLimit = customLimits.monthlyTransaction;
  //   if (customLimits.singleRedemption)
  //     updateData.singleRedemptionLimit = customLimits.singleRedemption;
  //   if (customLimits.dailyRedemption)
  //     updateData.dailyRedemptionLimit = customLimits.dailyRedemption;
  //   if (customLimits.monthlyRedemption)
  //     updateData.monthlyRedemptionLimit = customLimits.monthlyRedemption;
  //   if (expiresAt) {
  //     updateData.expiresAt = expiresAt;
  //   }

  //   return this.prisma.transactionLimits.upsert({
  //     where: { userId },
  //     update: updateData,
  //     create: {
  //       userId,
  //       ...updateData,
  //       // Initialize tracking
  //       dailyMinted: 0,
  //       monthlyMinted: 0,
  //       dailyTransactionSpent: 0,
  //       monthlyTransactionSpent: 0,
  //       dailyWithdrawn: 0,
  //       monthlyWithdrawn: 0,
  //       singleTransactionLimit: updateData.singleTransactionLimit || 0,
  //       dailyTransactionLimit: updateData.dailyTransactionLimit || 0,
  //       monthlyTransactionLimit: updateData.monthlyTransactionLimit || 0,
  //       singleMintLimit: updateData.singleMintLimit || 0,
  //       dailyMintLimit: updateData.dailyMintLimit || 0,
  //       monthlyMintLimit: updateData.monthlyMintLimit || 0,
  //       singleRedemptionLimit: updateData.singleRedemptionLimit || 0,
  //       dailyRedemptionLimit: updateData.dailyRedemptionLimit || 0,
  //       monthlyRedemptionLimit: updateData.monthlyRedemptionLimit || 0,
  //     },
  //   });
  // }

  /**
   * Temporarily increase limits (for verified need)
   */
  // async temporarilyIncreaseLimits(
  //   userId: string,
  //   multiplier: number, // e.g., 2 for 2x limits
  //   durationDays: number,
  //   staffId: string,
  //   reason: string,
  // ) {
  //   const current = await this.getUserLimits(userId);

  //   const expiresAt = new Date();
  //   expiresAt.setDate(expiresAt.getDate() + durationDays);

  //   return this.setCustomLimits(
  //     userId,
  //     {
  //       dailyMint: Number(current.dailyMintLimit) * multiplier,
  //       monthlyMint: Number(current.monthlyMintLimit) * multiplier,
  //       dailyTransaction: Number(current.dailyTransactionLimit) * multiplier,
  //       monthlyTransaction:
  //         Number(current.monthlyTransactionLimit) * multiplier,
  //     },
  //     staffId,
  //     `Temporary increase: ${reason}`,
  //     expiresAt,
  //   );
  // }

  /**
   * Reduce limits based on risk (suspicious activity)
   */
  // async reduceLimitsForRisk(
  //   userId: string,
  //   reductionPercentage: number, // e.g., 50 for 50% reduction
  //   staffId: string,
  //   reason: string,
  // ) {
  //   const current = await this.getUserLimits(userId);
  //   const factor = (100 - reductionPercentage) / 100;

  //   return this.prisma.transactionLimits.update({
  //     where: { userId },
  //     data: {
  //       limitsType: 'RESTRICTED',
  //       riskAdjustment: 'REDUCED',
  //       adjustmentNotes: reason,
  //       setBy: staffId,
  //       setAt: new Date(),

  //       // Reduce all limits
  //       dailyMintLimit: Number(current.dailyMintLimit) * factor,
  //       monthlyMintLimit: Number(current.monthlyMintLimit) * factor,
  //       dailyTransactionLimit: Number(current.dailyTransactionLimit) * factor,
  //       monthlyTransactionLimit:
  //         Number(current.monthlyTransactionLimit) * factor,
  //     },
  //   });
  // }

  /**
   * Reset to tier defaults
   */
  // async resetToTierDefaults(userId: string, staffId: string) {
  //   const user = await this.prisma.user.findUnique({
  //     where: { id: userId },
  //   });

  //   if (!user) {
  //     throw new Error('User not found');
  //   }

  //   const tierDefaults = await this.getTierLimits(user.kycTier);

  //   return this.prisma.transactionLimits.update({
  //     where: { userId },
  //     data: {
  //       limitsType: 'DEFAULT',
  //       basedOnKycTier: true,
  //       riskAdjustment: 'NONE',
  //       setBy: staffId,
  //       setAt: new Date(),
  //       expiresAt: null,
  //       customReason: null,
  //       adjustmentNotes: null,

  //       // Reset to tier defaults
  //       ...tierDefaults,
  //     },
  //   });
  // }

  /**
   * Check if limits have expired and need reset
   */
  // async checkAndResetExpiredLimits(userId: string) {
  //   const limits = await this.prisma.transactionLimits.findUnique({
  //     where: { userId },
  //   });

  //   if (!limits) return;

  //   // Check if custom limits expired
  //   if (limits.expiresAt && limits.expiresAt < new Date()) {
  //     // Reset to tier defaults
  //     const user = await this.prisma.user.findUnique({
  //       where: { id: userId },
  //     });

  //     if (!user) {
  //       throw new Error('User not found');
  //     }

  //     const tierDefaults = await this.getTierLimits(user.kycTier);

  //     await this.prisma.transactionLimits.update({
  //       where: { userId },
  //       data: {
  //         limitsType: 'DEFAULT',
  //         basedOnKycTier: true,
  //         expiresAt: null,
  //         customReason: 'Temporary limits expired',
  //         ...tierDefaults,
  //       },
  //     });
  //   }
  // }

  /**
   * Get user's current limits
   */
  // async getUserLimits(userId: string) {
  //   // Check for expired limits first
  //   await this.checkAndResetExpiredLimits(userId);

  //   const limits = await this.prisma.transactionLimits.findUnique({
  //     where: { userId },
  //   });

  //   if (!limits) {
  //     // Initialize with tier defaults
  //     const user = await this.prisma.user.findUnique({
  //       where: { id: userId },
  //     });

  //     if (!user) {
  //       throw new Error('User not found');
  //     }
  //     return this.initializeLimits(userId, user.kycTier);
  //   }

  //   return limits;
  // }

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
          minimumDeposit: validFields.minimumDeposit ?? 0,
          singleMint: validFields.singleMint ?? 0,
          dailyMint: validFields.dailyMint ?? 0,
          monthlyMint: validFields.monthlyMint ?? 0,
          singleRedemption: validFields.singleRedemption ?? 0,
          dailyRedemption: validFields.dailyRedemption ?? 0,
          monthlyRedemption: validFields.monthlyRedemption ?? 0,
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

    return {
      id: limits?.id || '',
      tier: limits?.tier || tier,
      minimumDeposit: Number(limits?.minimumDeposit) || 0,
      singleMint: Number(limits?.singleMint) || 0,
      dailyMint: Number(limits?.dailyMint) || 0,
      monthlyMint: Number(limits?.monthlyMint) || 0,
      singleRedemption: Number(limits?.singleRedemption) || 0,
      dailyRedemption: Number(limits?.dailyRedemption) || 0,
      monthlyRedemption: Number(limits?.monthlyRedemption) || 0,
    };
  }
}
