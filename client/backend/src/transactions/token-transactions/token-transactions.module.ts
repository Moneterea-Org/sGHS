import { Module } from '@nestjs/common';

import { TransactionController } from './token-transactions.controller';
import { TokenTransactionService } from './token-transactions.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { TokenConfigService } from 'src/accounts/wallet/config/token-config.service';
import { WalletModule } from 'src/accounts/wallet/wallet.module';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { tokenMintService } from 'src/token-mint/token-mint.service';
import { FiatAccountService } from 'src/accounts/fiat-account/fiat-account.service';
import { LimitsService } from 'src/limits/limits.service';
import { MailService } from 'src/mail/mail.service';

@Module({
  imports: [PrismaModule, AuditLogsModule, WalletModule],
  controllers: [TransactionController],
  providers: [
    TokenTransactionService,
    AuditLogsService,
    TokenConfigService,
    tokenMintService,
    FiatAccountService,
    LimitsService,
    MailService,
  ],
  exports: [TokenTransactionService],
})
export class TokenTransactionModule {}
