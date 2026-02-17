import { Module } from '@nestjs/common';
import { LimitsService } from './limits.service';
import { LimitsAdminController } from './limits.controller';

@Module({
  providers: [LimitsService],
  controllers: [LimitsAdminController],
  exports: [LimitsService],
})
export class LimitsModule {}
