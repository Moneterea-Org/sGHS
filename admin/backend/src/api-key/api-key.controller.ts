import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiKeyService } from './api-key.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@Controller('staff/api-keys')
@UseGuards(SessionAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeyService: ApiKeyService) { }

  @Get()
  async getMyApiKeys(staffId: string) {
    return this.apiKeyService.getStaffApiKeys(staffId);
  }
  @Post(':keyId/regenerate')
  async regenerateKey(
    @Req() req: Request & { user: { sub: string } },
    @Param('keyId') keyId: string,
  ) {
    const staffId = req.user.sub;
    return this.apiKeyService.regenerateSecretKey(keyId, staffId);
  }

  @Delete(':keyId')
  async revokeKey(
    @Req() req: Request & { user: { sub: string } },
    @Param('keyId') keyId: string,
  ) {
    const staffId = req.user.sub;
    return this.apiKeyService.revokeApiKey(keyId, staffId);
  }
}
