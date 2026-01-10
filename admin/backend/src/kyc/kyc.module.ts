import { Module } from '@nestjs/common';
import { KycService } from './kyc.service';
import { KycController } from './kyc.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ExternalKycProvider } from './providers/external-kyc.provider';
import { MailService } from 'src/mail/mail.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { DocumentsService } from 'src/documents/documents.service';
import { BusinessKycService } from './business-kyc.service';
import { LimitsService } from 'src/limits/limits.service';

@Module({
  imports: [PrismaModule],
  controllers: [KycController],
  providers: [
    KycService,
    ExternalKycProvider,
    MailService,
    AuditLogsService,
    DocumentsService,
    BusinessKycService,
    LimitsService,
  ],
  exports: [KycService],
})
export class KycModule { }
