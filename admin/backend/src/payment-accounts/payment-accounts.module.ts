import { Module } from '@nestjs/common';
import { PaymentAccountsService } from './payment-accounts.service';
import { AdminPaymentAccountsController } from './payment-accounts.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [PaymentAccountsService, AuditLogsService],
  controllers: [AdminPaymentAccountsController],
})
export class PaymentAccountsModule {}
