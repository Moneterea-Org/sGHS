import { Module } from '@nestjs/common';
import { AuditLogsController } from './auditlogs.controller';
import { AuditLogsService } from './auditlogs.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@Module({
  controllers: [AuditLogsController],
  providers: [AuditLogsService, SessionAuthGuard],
})
export class AuditLogsModule { }
