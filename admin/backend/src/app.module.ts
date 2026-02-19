import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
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
import { TokenTransactionModule } from './token-transactions/token-transactions.module';
import { KycModule } from './kyc/kyc.module';
import { LimitsModule } from './limits/limits.module';
import { RedeemModule } from './redeem/redeem.module';
import { ClientModule } from './clients/client.module';
import { AuthPolicyModule } from './auth-policy/auth-policy.module';
import { EmailSettingsModule } from './email-settings/email-settings.module';
import { BlockchainSettingsModule } from './blockchain-settings/blockchain-settings.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReconciliationModule } from './reconciliation/reconciliation.module';
import { TokenMintModule } from './blockchain-config/token-mint/token-mint.module';

@Module({
  imports: [
    // Load environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Event emitter for event-driven architecture
    EventEmitterModule.forRoot(),

    // Schedule module for cron jobs
    ScheduleModule.forRoot(),

    // Application modules
    PrismaModule,
    MailModule,
    EmailSettingsModule,
    BlockchainSettingsModule,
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
    TokenTransactionModule,
    KycModule,
    LimitsModule,
    RedeemModule,
    ClientModule,
    AuthPolicyModule,
    DashboardModule,
    ReconciliationModule,
    TokenMintModule,
  ],
  providers: [CleanupService],
})
export class AppModule {}
