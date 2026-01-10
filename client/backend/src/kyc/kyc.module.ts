import { Module } from '@nestjs/common';
import { KycService } from './standard-kyc.service';
import { KycController } from './kyc.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ExternalKycProvider } from './providers/external-kyc.provider';
import { UsersService } from 'src/users/user.service';
import { MailService } from 'src/mail/mail.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { DocumentsService } from 'src/documents/documents.service';
import { BusinessKycService } from './business-kyc.service';
import { WalletModule } from 'src/accounts/wallet/wallet.module';

@Module({
  imports: [PrismaModule, WalletModule],
  controllers: [KycController],
  providers: [
    KycService,
    ExternalKycProvider,
    UsersService,
    MailService,
    AuditLogsService,
    DocumentsService,
    BusinessKycService,
  ],
  exports: [KycService],
})
export class KycModule {}
