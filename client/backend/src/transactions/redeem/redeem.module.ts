import { Module } from '@nestjs/common';
import { RedeemService } from './redeem.service';
import { RedeemController } from './redeem.controller';
import { RedemptionSweeperService } from './redemption-sweeper.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { HdWalletService } from 'src/blockchain-config/hd-wallet.service';
import { BurnWalletReadService } from 'src/blockchain-config/burn-wallet-read.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { LimitsModule } from 'src/limits/limits.module';

@Module({
  imports: [LimitsModule],
  providers: [
    RedeemService,
    RedemptionSweeperService,
    HdWalletService,
    PrismaService,
    AuditLogsService,
    ChainConfigService,
    TokenConfigService,
    BurnWalletReadService,
  ],
  controllers: [RedeemController],
  exports: [RedeemService, HdWalletService],
})
export class RedeemModule {}
