import { Module } from '@nestjs/common';
import { MFAService } from './mfaservice.service';
import { MfaserviceController } from './mfaservice.controller';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@Module({
  controllers: [MfaserviceController],
  providers: [MFAService, SessionAuthGuard],
})
export class MfaserviceModule { }
