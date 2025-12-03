import { Module } from '@nestjs/common';
import { MFAService } from './mfaservice.service';
import { MfaserviceController } from './mfaservice.controller';
import { SessionStrategy } from 'src/sucurity-guards/strategies/SessionStrategy';

@Module({
  controllers: [MfaserviceController],
  providers: [MFAService, SessionStrategy],
})
export class MfaserviceModule { }
