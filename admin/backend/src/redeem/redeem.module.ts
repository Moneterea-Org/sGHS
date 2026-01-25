import { Module } from '@nestjs/common';
import { RedeemService } from './redeem.service';
import { RedemptionMonitorService } from './redemption-monitor.service';
import { AlchemyRedemptionMonitorService } from './alchemy-redemption-monitor.service';
import { SimpleRedemptionMonitorService } from './simple-redemption-monitor.service';
import { RedemptionArchivingService } from './redemption-archiving.service';
import { FixActualBalanceService } from './fix-actual-balance.service';
import { AdminRedeemController } from './redeem.controller';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [AuditLogsModule, ScheduleModule],
  providers: [
    RedeemService,
    SimpleRedemptionMonitorService, // Primary: Simple, reliable, tiered checking
    AlchemyRedemptionMonitorService, // Secondary: If Alchemy configured
    RedemptionMonitorService, // Fallback: Original implementation
    RedemptionArchivingService,
    FixActualBalanceService,
  ],
  controllers: [AdminRedeemController],
  exports: [
    SimpleRedemptionMonitorService,
    RedemptionMonitorService,
    AlchemyRedemptionMonitorService,
    RedemptionArchivingService,
    FixActualBalanceService,
  ],
})
export class RedeemModule {}
