import { Module } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@Module({
  providers: [DocumentsService, AuditLogsService, SessionAuthGuard],
  controllers: [DocumentsController],
})
export class DocumentsModule { }
