import { Module } from '@nestjs/common';
import { BootstrapService } from './bootstrap.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { BootstrapController } from './bootstrap.controller';
import { AuthService } from 'src/auth/auth.service';
import { MailService } from 'src/mail/mail.service';
import { MFAService } from 'src/mfaservice/mfaservice.service';

@Module({
  providers: [
    BootstrapService,
    AuditLogsService,
    AuthService,
    MailService,
    MFAService,
  ],
  controllers: [BootstrapController],
})
export class BootstrapModule {}
