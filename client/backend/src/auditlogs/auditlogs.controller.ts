import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { PermissionsGuard } from '../sucurity-guards/guards/permissions.guard';
import { Permissions } from '../sucurity-guards/guards/decorators/permissions.decorator';
import { AuditLogsService } from './auditlogs.service';
import {
  ActivityLogPayload,
  AuditLogPayload,
} from 'src/@types/auditlogs/audit-log.type';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@ApiTags('audit-logs')
@Controller('api/audit-logs')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) { }

  // Get user audit logs // audit_log.read_user
  // GET /audit-logs/user/:userId
  @Get('user/:userId')
  @Permissions('audit_log.read_user')
  @ApiOperation({ summary: 'Get audit logs for a specific user' })
  @ApiResponse({
    status: 200,
    description: 'List of audit logs for the user',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getAuditLogs(
    @Param('userId') userId: string,
  ): Promise<AuditLogPayload[]> {
    return this.auditLogsService.getAuditLogs(userId);
  }

  // Get user activity logs // activity_log.read_user
  // GET /audit-logs/user/:userId/activity-logs
  @Get('user/:userId/activity-logs')
  @Permissions('activity_log.read_user')
  @ApiOperation({ summary: 'Get activity logs for a specific user' })
  @ApiResponse({
    status: 200,
    description: 'List of activity logs for the user',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getActivityLogs(
    @Param('userId') userId: string,
  ): Promise<ActivityLogPayload[]> {
    return this.auditLogsService.getActivityLogs(userId);
  }
}
