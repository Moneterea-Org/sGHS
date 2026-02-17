import { Module } from '@nestjs/common';
import { LimitsService } from './limits.service';
import { LimitsAdminController } from './limits.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [LimitsService, AuditLogsService],
  controllers: [LimitsAdminController],
})
export class LimitsModule {}
