import { Module } from '@nestjs/common';

import { TransactionController } from './token-transactions.controller';
import { TokenTransactionService } from './token-transactions.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { WalletModule } from 'src/accounts/wallet/wallet.module';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { FiatAccountService } from 'src/accounts/fiat-account/fiat-account.service';
import { LimitsService } from 'src/limits/limits.service';
import { MailService } from 'src/mail/mail.service';
import { FiatTransactionService } from '../fiat-transactions/fiat-transactions.service';

@Module({
  imports: [PrismaModule, AuditLogsModule, WalletModule],
  controllers: [TransactionController],
  providers: [
    TokenTransactionService,
    AuditLogsService,
    FiatAccountService,
    LimitsService,
    MailService,
    FiatTransactionService,
  ],
  exports: [TokenTransactionService],
})
export class TokenTransactionModule {}
