import { Module } from '@nestjs/common';
import { FiatTransactionService } from './fiat-transactions.service';
import { ClientFiatTransactionController } from './client-fiat-transactions.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [FiatTransactionService, AuditLogsService],
  controllers: [ClientFiatTransactionController],
})
export class FiatTransactionsModule {}
