import { Module } from '@nestjs/common';
import { CleanupController } from './cleanup.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { CleanupService } from './cleanup.service';

@Module({
  controllers: [CleanupController],
  providers: [CleanupService, AuditLogsService],
})
export class CleanupModule {}
