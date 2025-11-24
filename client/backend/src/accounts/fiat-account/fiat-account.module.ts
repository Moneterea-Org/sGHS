import { Module } from '@nestjs/common';
import { FiatAccountService } from './fiat-account.service';
import { FiatAccountController } from './fiat-account.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { MailService } from 'src/mail/mail.service';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [FiatAccountController],
  providers: [FiatAccountService, AuditLogsService, MailService],
  exports: [FiatAccountService],
})
export class FiatAccountModule {}
