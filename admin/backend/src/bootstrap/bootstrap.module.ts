import { Module } from '@nestjs/common';
import { BootstrapService } from './bootstrap.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { BootstrapController } from './bootstrap.controller';

@Module({
  providers: [BootstrapService, AuditLogsService],
  controllers: [BootstrapController],
})
export class BootstrapModule {}
