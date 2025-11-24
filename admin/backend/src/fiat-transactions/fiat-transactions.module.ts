import { Module } from '@nestjs/common';
import { AdminFiatTransactionController } from './fiat-transactions.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AdminFiatTransactionService } from './fiat-transactions.service';

@Module({
  providers: [AdminFiatTransactionService, AuditLogsService],
  controllers: [AdminFiatTransactionController],
})
export class FiatTransactionsModule {}
