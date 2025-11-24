import { Module } from '@nestjs/common';
import { AccessControlService } from './access-control.service';
import { AccessControlController } from './access-control.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

@Module({
  providers: [AccessControlService, AuditLogsService],
  controllers: [AccessControlController],
})
export class AccessControlModule {}
