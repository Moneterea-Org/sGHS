import { Controller, UseGuards, Get } from '@nestjs/common';
import { LimitsService, PerChainRedemptionLimit } from './limits.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';

@Controller('limits')
@UseGuards(SessionAuthGuard)
export class LimitsAdminController {
  constructor(private readonly limitsService: LimitsService) {}

  /**
   * Get user's current limits
   */
  @Get()
  async getUserLimits(@CurrentUserId() userId: string) {
    return this.limitsService.getUserLimits(userId);
  }

  /**
   * Get per-chain redemption limits
   */
  @Get('per-chain-redemption')
  async getPerChainRedemptionLimits(
    @CurrentUserId() userId: string,
  ): Promise<PerChainRedemptionLimit[]> {
    return this.limitsService.getPerChainRedemptionLimits(userId);
  }
}
