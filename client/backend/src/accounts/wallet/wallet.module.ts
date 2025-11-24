import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';
import { ChainConfigService } from './config/chain-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { TokenConfigService } from './config/token-config.service';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { MailService } from 'src/mail/mail.service';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [WalletController],
  providers: [
    WalletService,
    ChainConfigService,
    AuditLogsService,
    TokenConfigService,
    MailService,
  ],
  exports: [WalletService, ChainConfigService],
})
export class WalletModule {}
