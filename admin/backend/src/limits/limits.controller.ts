import { Controller, UseGuards, Get, Put, Param, Body } from '@nestjs/common';
import { LimitsService } from './limits.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { KycTier } from '../../prisma/generated';

@Controller('limits')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class LimitsAdminController {
  constructor(private readonly limitsService: LimitsService) {}

  /**
   * Get user's current limits
   */
  // @Get('users/:userId')
  // @Permissions('view_user_limits')
  // async getUserLimits(@Param('userId') userId: string) {
  //   return this.limitsService.getUserLimits(userId);
  // }

  /**
   * Set custom limits for a user
   */
  // @Post('users/:userId/custom')
  // @Permissions('update_user_limits')
  // async setCustomLimits(
  //   @Param('userId') userId: string,
  //   @Body()
  //   body: {
  //     limits: {
  //       dailyMint?: number;
  //       monthlyMint?: number;
  //       dailyTransaction?: number;
  //       monthlyTransaction?: number;
  //       dailyWithdrawal?: number;
  //       monthlyWithdrawal?: number;
  //     };
  //     reason: string;
  //     expiresAt?: Date;
  //   },
  //   @Req() staffId: { user: { sub: string } },
  // ) {
  //   return this.limitsService.setCustomLimits(
  //     userId,
  //     body.limits,
  //     staffId.user.sub,
  //     body.reason,
  //     body.expiresAt,
  //   );
  // }

  /**
   * Get tier limits configuration
   */
  @Get('tiers/:tier')
  @Permissions('view_tier_limits')
  async getTierLimits(@Param('tier') tier: KycTier) {
    return this.limitsService.getTierLimits(tier);
  }

  /**
   * Update tier limits configuration
   */
  @Put('tiers/:tier')
  @Permissions('update_tier_limits')
  async updateTierLimits(
    @Param('tier') tier: KycTier,
    @Body() body: Record<string, number | boolean>,
  ) {
    return this.limitsService.updateTierLimits(tier, body);
  }

  /**
   * Temporarily increase limits
   */
  // @Post('users/:userId/temporary-increase')
  // @Permissions('update_user_limits')
  // async temporaryIncrease(
  //   @Param('userId') userId: string,
  //   @Body()
  //   body: {
  //     multiplier: number;
  //     durationDays: number;
  //     reason: string;
  //   },
  //   @Req() staffId: { user: { sub: string } },
  // ) {
  //   return this.limitsService.temporarilyIncreaseLimits(
  //     userId,
  //     body.multiplier,
  //     body.durationDays,
  //     staffId.user.sub,
  //     body.reason,
  //   );
  // }

  /**
   * Reduce limits for risk
   */
  // @Post('users/:userId/reduce-for-risk')
  // @Permissions('update_user_limits')
  // async reduceForRisk(
  //   @Param('userId') userId: string,
  //   @Body()
  //   body: {
  //     reductionPercentage: number;
  //     reason: string;
  //   },
  //   @Req() staffId: { user: { sub: string } },
  // ) {
  //   return this.limitsService.reduceLimitsForRisk(
  //     userId,
  //     body.reductionPercentage,
  //     staffId.user.sub,
  //     body.reason,
  //   );
  // }

  /**
   * Reset to tier defaults
   */
  // @Post('users/:userId/reset')
  // @Permissions('update_user_limits')
  // async resetToDefaults(
  //   @Param('userId') userId: string,
  //   @Req() staffId: { user: { sub: string } },
  // ) {
  //   return this.limitsService.resetToTierDefaults(userId, staffId.user.sub);
  // }
}
