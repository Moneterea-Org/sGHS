import { Module } from '@nestjs/common';
import { AuditLogsController } from './auditlogs.controller';
import { AuditLogsService } from './auditlogs.service';
import { AuditLogExportService } from './audit-log-export.service';

@Module({
  controllers: [AuditLogsController],
  providers: [AuditLogsService, AuditLogExportService],
  exports: [AuditLogsService],
})
export class AuditLogsModule {}
