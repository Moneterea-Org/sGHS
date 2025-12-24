import { Module } from '@nestjs/common';
import { RedeemService } from './redeem.service';
import { RedeemController } from './redeem.controller';
import { ChainConfigService } from 'src/accounts/wallet/config/chain-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { LimitsModule } from 'src/limits/limits.module';

@Module({
  imports: [LimitsModule],
  providers: [
    RedeemService,
    ChainConfigService,
    PrismaService,
    AuditLogsService,
  ],
  controllers: [RedeemController],
})
export class RedeemModule {}
