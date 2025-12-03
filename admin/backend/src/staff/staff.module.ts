import { Module } from '@nestjs/common';
import { StaffService } from './staff.service';
import { StaffController } from './staff.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { JwtService } from '@nestjs/jwt';
import { DocumentsService } from 'src/documents/documents.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [
    StaffService,
    PrismaService,
    MailService,
    JwtService,
    DocumentsService,
    AuditLogsService,
  ],
  controllers: [StaffController],
})
export class StaffModule {}
