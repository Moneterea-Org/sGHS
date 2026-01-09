import { Module } from '@nestjs/common';
import { KycAdminController } from './kyc-admin.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ExternalKycProvider } from './providers/external-kyc.provider';
import { MailService } from 'src/mail/mail.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { DocumentsService } from 'src/documents/documents.service';
import { LimitsService } from 'src/limits/limits.service';
import { KycReviewService } from './services/kyc-review.service';
import { KycEventListeners } from './events/kyc.listeners';

@Module({
  imports: [PrismaModule],
  controllers: [KycAdminController],
  providers: [
    KycReviewService,
    ExternalKycProvider,
    MailService,
    AuditLogsService,
    DocumentsService,
    LimitsService,
    KycEventListeners,
  ],
  exports: [KycReviewService],
})
export class KycModule { }
