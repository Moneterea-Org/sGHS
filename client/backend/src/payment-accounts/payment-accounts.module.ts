import { Module } from '@nestjs/common';
import { PaymentAccountsService } from './payment-accounts.service';
import { ClientPaymentAccountsController } from './client-payment-accounts.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [PaymentAccountsService, AuditLogsService],
  controllers: [ClientPaymentAccountsController],
})
export class PaymentAccountsModule {}
