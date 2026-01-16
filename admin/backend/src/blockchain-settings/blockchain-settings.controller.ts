import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BlockchainSettingsService } from './blockchain-settings.service';
import { UpdateBlockchainSettingsDto } from './dto';
import { SessionAuthGuard } from '../sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from '../sucurity-guards/guards/permissions.guard';
import { Permissions } from '../sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from '../sucurity-guards/guards/decorators/current-staff.decorator';
import { PERMISSIONS } from '../permissions/permission-registry';

@Controller('settings/blockchain')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class BlockchainSettingsController {
  constructor(
    private readonly blockchainSettingsService: BlockchainSettingsService,
  ) {}

  @Get()
  @Permissions(PERMISSIONS.BLOCKCHAIN_SETTINGS_READ as string)
  async getSettings() {
    console.log('Fetching blockchain settings 🚀');
    return this.blockchainSettingsService.getSettings();
  }

  @Put()
  @Permissions(PERMISSIONS.BLOCKCHAIN_SETTINGS_UPDATE)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async updateSettings(
    @Body() data: UpdateBlockchainSettingsDto,
    @CurrentStaffId() staffId: string,
  ) {
    return this.blockchainSettingsService.updateSettings(data, staffId);
  }
}
