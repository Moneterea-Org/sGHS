import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { JwtService } from '@nestjs/jwt';
import { DocumentsService } from 'src/documents/documents.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { UsersService } from './user.service';
import { UsersController } from './user.controller';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { LimitsModule } from 'src/limits/limits.module';

@Module({
  imports: [LimitsModule],
  providers: [
    UsersService,
    PrismaService,
    MailService,
    JwtService,
    DocumentsService,
    AuditLogsService,
    SessionAuthGuard,
  ],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
