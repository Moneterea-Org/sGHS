import {
  Controller,
  Get,
  Param,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { Request } from 'express';
import { PermissionsGuard } from '../sucurity-guards/guards/permissions.guard';
import { Permissions } from '../sucurity-guards/guards/decorators/permissions.decorator';
import { AuditLogsService } from './auditlogs.service';
import {
  ActivityLogPayload,
  AuditLogDetailContext,
  AuditLogPayload,
} from 'src/@types/auditlogs/audit-log.type';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@ApiTags('audit-logs')
@Controller('audit-logs')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) { }

  // Get all audit logs for authenticated staff member // audit_log.read
  // GET /audit-logs
  @Get()
  @Permissions(PERMISSIONS.AUDIT_LOG_READ)
  @ApiOperation({
    summary: 'Get audit logs for the authenticated staff member',
  })
  @ApiResponse({
    status: 200,
    description: 'List of audit logs for the authenticated staff member',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async getOwnAuditLogs(
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<AuditLogPayload[]> {
    if (!req.user || !req.user.sub) {
      throw new BadRequestException('User authentication required.');
    }
    return this.auditLogsService.getAuditLogs(req.user.sub);
  }

  // Get detailed audit log by ID // audit_log.read_detail
  // GET /audit-logs/detail/:logId
  @Get(':logId')
  @Permissions(PERMISSIONS.AUDIT_LOG_READ_DETAIL)
  @ApiOperation({ summary: 'Get detailed audit log by ID' })
  @ApiResponse({
    status: 200,
    description: 'Detailed audit log information',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Audit log not found' })
  async getDetailedAuditLog(
    @Param('logId') logId: string,
  ): Promise<AuditLogDetailContext> {
    return await this.auditLogsService.getAuditLogDetailContext(logId);
  }

  // Get staff audit logs // audit_log.read_staff
  // GET /audit-logs/staff/:staffId
  @Get('staff/:staffId')
  @Permissions(PERMISSIONS.AUDIT_LOG_READ_STAFF)
  @ApiOperation({ summary: 'Get audit logs for a specific staff member' })
  @ApiResponse({
    status: 200,
    description: 'List of audit logs for the staff member',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async getAuditLogs(
    @Param('staffId') staffId: string,
  ): Promise<AuditLogPayload[]> {
    return this.auditLogsService.getAuditLogs(staffId);
  }

  // Get staff activity logs // activity_log.read_staff
  // GET /audit-logs/staff/:staffId/activity-logs
  @Get('staff/:staffId/activity-logs')
  @Permissions(PERMISSIONS.ACTIVITY_LOG_READ_STAFF)
  @ApiOperation({ summary: 'Get activity logs for a specific staff member' })
  @ApiResponse({
    status: 200,
    description: 'List of activity logs for the staff member',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async getActivityLogs(
    @Param('staffId') staffId: string,
  ): Promise<ActivityLogPayload[]> {
    return this.auditLogsService.getActivityLogs(staffId);
  }
}
