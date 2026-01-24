import { Module, forwardRef } from '@nestjs/common';
import { CleanupController } from './cleanup.controller';
import { CleanupSettingsController } from './cleanup-settings.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { CleanupService } from './cleanup.service';
import { CleanupSettingsService } from './cleanup-settings.service';
import { RedeemModule } from '../redeem/redeem.module';

@Module({
  imports: [RedeemModule],
  controllers: [CleanupController, CleanupSettingsController],
  providers: [
    {
      provide: CleanupService,
      useClass: CleanupService,
    },
    {
      provide: CleanupSettingsService,
      useClass: CleanupSettingsService,
    },
    {
      provide: 'CleanupService',
      useExisting: CleanupService,
    },
    AuditLogsService,
  ],
  exports: [CleanupService, CleanupSettingsService],
})
export class CleanupModule {}
