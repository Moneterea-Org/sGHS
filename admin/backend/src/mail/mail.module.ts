import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [MailService, AuditLogsService],
  exports: [MailService],
  controllers: [MailController],
})
export class MailModule {}
