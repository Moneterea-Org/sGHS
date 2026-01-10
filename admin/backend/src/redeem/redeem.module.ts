import { Module } from '@nestjs/common';
import { RedeemService } from './redeem.service';
import { AdminRedeemController } from './redeem.controller';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { ChainConfigService } from 'src/wallet/chain-config.service';
import { TokenConfigService } from 'src/wallet/config/token-config.service';

@Module({
  imports: [AuditLogsModule],
  providers: [RedeemService, ChainConfigService, TokenConfigService],
  controllers: [AdminRedeemController],
})
export class RedeemModule {}
