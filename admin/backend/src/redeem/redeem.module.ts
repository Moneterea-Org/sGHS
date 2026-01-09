import { Module } from '@nestjs/common';
import { RedeemService } from './redeem.service';
import { AdminRedeemController } from './redeem.controller';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';

@Module({
  imports: [AuditLogsModule],
  providers: [RedeemService],
  controllers: [AdminRedeemController],
})
export class RedeemModule {}
