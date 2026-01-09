import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { EmailSettingsService } from './email-settings.service';
import type { UpdateEmailSettingsDto } from './email-settings.service';
import { SessionAuthGuard } from '../sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from '../sucurity-guards/guards/permissions.guard';
import { Permissions } from '../sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from '../sucurity-guards/guards/decorators/current-staff.decorator';
import { PERMISSIONS } from '../permissions/permission-registry';
import type { Request } from 'express';

@Controller('settings/email')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class EmailSettingsController {
  constructor(private readonly emailSettingsService: EmailSettingsService) {}

  @Get()
  @Permissions(PERMISSIONS.EMAIL_SETTINGS_READ)
  async getSettings() {
    return this.emailSettingsService.getSettings();
  }

  @Put()
  @Permissions(PERMISSIONS.EMAIL_SETTINGS_UPDATE)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async updateSettings(
    @Body() data: UpdateEmailSettingsDto,
    @CurrentStaffId() staffId: string,
  ) {
    return this.emailSettingsService.updateSettings(data, staffId);
  }
}
