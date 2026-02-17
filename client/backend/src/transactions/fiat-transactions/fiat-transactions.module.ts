import { Module } from '@nestjs/common';
import { FiatTransactionService } from './fiat-transactions.service';
import { ClientFiatTransactionController } from './client-fiat-transactions.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { LimitsModule } from 'src/limits/limits.module';

@Module({
  imports: [PrismaModule, AuditLogsModule, LimitsModule],
  providers: [FiatTransactionService, AuditLogsService],
  controllers: [ClientFiatTransactionController],
  exports: [FiatTransactionService],
})
export class FiatTransactionsModule {}
