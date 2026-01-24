import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CleanupService } from './cleanup.service';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Controller('admin/cleanup')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@Permissions(PERMISSIONS.CLEANUP_MANAGE)
export class CleanupController {
  constructor(private readonly cleanupService: CleanupService) {}

  @Get('settings')
  @Permissions(PERMISSIONS.CLEANUP_MANAGE)
  getSettings() {
    return this.cleanupService.getCurrentSettings();
  }

  @Get('stats')
  async getStats() {
    return await this.cleanupService.getCleanupStats();
  }

  @Post('run-all')
  async runAllCleanup() {
    return await this.cleanupService.cleanupAll();
  }

  @Post('login-attempts')
  async cleanLoginAttempts() {
    const count = await this.cleanupService.cleanOldLoginAttempts();
    return { message: `Deleted ${count} old login attempts` };
  }

  @Post('audit-logs')
  async cleanAuditLogs() {
    const count = await this.cleanupService.cleanOldAuditLogs();
    return { message: `Deleted ${count} old audit logs` };
  }

  @Post('refresh-tokens')
  async cleanRefreshTokens() {
    const count = await this.cleanupService.cleanExpiredRefreshTokens();
    return { message: `Deleted ${count} expired refresh tokens` };
  }
}
