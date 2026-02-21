import { Module } from '@nestjs/common';
import { ApiKeyService } from './api-key.service';
import { ApiKeysController } from './api-key.controller';

@Module({
  providers: [ApiKeyService],
  controllers: [ApiKeysController],
})
export class ApiKeyModule {}
