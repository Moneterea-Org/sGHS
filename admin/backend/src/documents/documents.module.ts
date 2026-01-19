import { Module } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [DocumentsService, AuditLogsService],
  controllers: [DocumentsController],
  exports: [DocumentsService],
})
export class DocumentsModule {}
