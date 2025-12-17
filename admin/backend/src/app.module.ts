import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { DocumentsModule } from './documents/documents.module';
import { StaffModule } from './staff/staff.module';
import { AuthModule } from './auth/auth.module';
import { AccessControlModule } from './access-control/access-control.module';
import { AuditLogsModule } from './auditlogs/auditlogs.module';
import { BootstrapModule } from './bootstrap/bootstrap.module';
import { MfaserviceModule } from './mfaservice/mfaservice.module';
import { CleanupService } from './cleanup/cleanup.service';
import { CleanupModule } from './cleanup/cleanup.module';
import { ApiKeyModule } from './api-key/api-key.module';
import { PaymentAccountsModule } from './payment-accounts/payment-accounts.module';
import { FiatTransactionsModule } from './fiat-transactions/fiat-transactions.module';
import { KycModule } from './kyc/kyc.module';
import { LimitsModule } from './limits/limits.module';
import { RedeemModule } from './redeem/redeem.module';
import { ClientModule } from './clients/client.module';
import { AuthPolicyModule } from './auth-policy/auth-policy.module';

@Module({
  imports: [
    // Load environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Application modules
    PrismaModule,
    MailModule,
    DocumentsModule,
    AuthModule,
    StaffModule,
    AccessControlModule,
    AuditLogsModule,
    BootstrapModule,
    MfaserviceModule,
    CleanupModule,
    ApiKeyModule,
    PaymentAccountsModule,
    FiatTransactionsModule,
    KycModule,
    LimitsModule,
    RedeemModule,
    ClientModule,
    AuthPolicyModule,
  ],
  providers: [CleanupService],
})
export class AppModule {}
