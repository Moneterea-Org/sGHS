import { Module } from '@nestjs/common';
import { FiatTransactionService } from './fiat-transactions.service';
import { ClientFiatTransactionController } from './client-fiat-transactions.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { LimitsModule } from 'src/limits/limits.module';

@Module({
  imports: [LimitsModule],
  providers: [FiatTransactionService, AuditLogsService],
  controllers: [ClientFiatTransactionController],
})
export class FiatTransactionsModule {}
