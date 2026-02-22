import { Module } from '@nestjs/common';
import { RedeemService } from './redeem.service';
import { RedemptionArchivingService } from './redemption-archiving.service';
import { FixActualBalanceService } from './fix-actual-balance.service';
import { AdminRedeemController } from './redeem.controller';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    AuditLogsModule,
    ScheduleModule,
  ],
  providers: [
    RedeemService,
    RedemptionArchivingService,
    FixActualBalanceService,
  ],
  controllers: [AdminRedeemController],
  exports: [
    RedemptionArchivingService,
    FixActualBalanceService,
  ],
})
export class RedeemModule { }
