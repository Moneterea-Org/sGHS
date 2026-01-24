import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CleanupSettingsService } from './cleanup-settings.service';
import { UpdateCleanupSettingsDto } from './dto/update-cleanup-settings.dto';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Controller('admin/cleanup-settings')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class CleanupSettingsController {
  constructor(
    private readonly cleanupSettingsService: CleanupSettingsService,
  ) {}

  @Get()
  @Permissions(PERMISSIONS.CLEANUP_MANAGE)
  async getSettings() {
    return this.cleanupSettingsService.getSettings();
  }

  @Put()
  @Permissions(PERMISSIONS.CLEANUP_MANAGE)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async updateSettings(
    @Body() data: UpdateCleanupSettingsDto,
    @CurrentStaffId() staffId: string,
  ) {
    return this.cleanupSettingsService.updateSettings(data, staffId);
  }

  @Put('reset')
  @Permissions(PERMISSIONS.CLEANUP_MANAGE)
  async resetToDefaults(@CurrentStaffId() staffId: string) {
    return this.cleanupSettingsService.resetToDefaults(staffId);
  }
}
