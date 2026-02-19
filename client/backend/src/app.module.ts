import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { DocumentsModule } from './documents/documents.module';
import { AuthModule } from './auth/auth.module';
import { AuditLogsModule } from './auditlogs/auditlogs.module';
import { UsersModule } from './users/user.module';
import { KycModule } from './kyc/kyc.module';
import { FiatTransactionsModule } from './transactions/fiat-transactions/fiat-transactions.module';
import { FiatAccountController } from './accounts/fiat-account/fiat-account.controller';
import { FiatAccountModule } from './accounts/fiat-account/fiat-account.module';
import { PaymentAccountsModule } from './payment-accounts/payment-accounts.module';
import { LimitsModule } from './limits/limits.module';
import { RedeemModule } from './transactions/redeem/redeem.module';
import { WalletModule } from './accounts/wallet/wallet.module';
import { TokenTransactionModule } from './transactions/token-transactions/token-transactions.module';
import { BlockchainConfigModule } from './blockchain-config/blockchain-config.module';
import { DashboardModule } from './dashboard/dashboard.module';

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
    BlockchainConfigModule,
    MailModule,
    DocumentsModule,
    AuthModule,
    UsersModule,
    AuditLogsModule,
    TokenTransactionModule,
    WalletModule,
    FiatAccountModule,
    KycModule,
    FiatTransactionsModule,
    PaymentAccountsModule,
    LimitsModule,
    RedeemModule,
    DashboardModule,
  ],
  controllers: [FiatAccountController],
})
export class AppModule {}
