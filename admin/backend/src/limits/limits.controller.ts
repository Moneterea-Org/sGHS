import { Controller, UseGuards, Get, Put, Param, Body } from '@nestjs/common';
import { LimitsService } from './limits.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import { KycTier } from '@prisma/client';

@Controller('limits')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class LimitsAdminController {
  constructor(private readonly limitsService: LimitsService) {}

  /**
   * Get all tier limits configuration (optimized bulk endpoint)
   * Note: This route must come before 'tiers/:tier' to avoid route conflicts
   */
  @Get('tiers')
  @Permissions(PERMISSIONS.VIEW_TIER_LIMITS)
  async getAllTierLimits() {
    return this.limitsService.getAllTierLimits();
  }

  /**
   * Get tier limits configuration for a specific tier
   */
  @Get('tiers/:tier')
  @Permissions(PERMISSIONS.VIEW_TIER_LIMITS)
  async getTierLimits(@Param('tier') tier: KycTier) {
    return this.limitsService.getTierLimits(tier);
  }

  /**
   * Update tier limits configuration
   */
  @Put('tiers/:tier')
  @Permissions(PERMISSIONS.UPDATE_TIER_LIMITS)
  async updateTierLimits(
    @Param('tier') tier: KycTier,
    @Body() body: Record<string, number | boolean>,
  ) {
    return this.limitsService.updateTierLimits(tier, body);
  }
}
