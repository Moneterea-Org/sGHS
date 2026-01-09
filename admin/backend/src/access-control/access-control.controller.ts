import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AccessControlService } from './access-control.service';
import {
  PermissionResponseDto,
  CreateRoleDto,
  UpdateRoleDto,
  RoleResponseDto,
  UpdateRolePermissionsDto,
  AssignRoleToStaffDto,
  BulkAssignRoleDto,
  StaffPermissionsResponseDto,
  StaffByRoleResponseDto,
  RoleAssignmentValidationDto,
  PermissionUsageStatsDto,
} from './dto/access-control.dto';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@ApiTags('access')
@Controller('access')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AccessControlController {
  constructor(private readonly acService: AccessControlService) {}

  // ============================================================================
  // PERMISSION ENDPOINTS
  // ============================================================================

  // NOTE: Permissions are system-managed via seed files.
  // Only deactivation/reactivation is allowed for emergency operational control.
  // To add new permissions, update the seed file and run migrations.

  // Find all permissions // permission.read
  // GET /access/permissions
  @Get('permissions')
  // @Permissions(PERMISSIONS.PERMISSION_READ)
  @ApiOperation({
    summary: 'Get all permissions',
    description:
      'Returns all system permissions. Permissions are managed via seed files.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all permissions',
    type: [PermissionResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  findAllPermissions(): Promise<PermissionResponseDto[]> {
    return this.acService.findAllPermissions();
  }

  // Find permission by ID // permission.read
  // GET /access/permissions/:id
  @Get('permissions/:id')
  @Permissions(PERMISSIONS.PERMISSION_READ)
  @ApiOperation({ summary: 'Get permission by ID' })
  @ApiResponse({
    status: 200,
    description: 'Permission details',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  findPermissionById(@Param('id') id: string): Promise<PermissionResponseDto> {
    return this.acService.findPermissionById(id);
  }

  // Get permission usage statistics // permission.read
  // GET /access/permissions/:id/usage-stats
  @Get('permissions/:id/usage-stats')
  @Permissions(PERMISSIONS.PERMISSION_READ)
  @ApiOperation({ summary: 'Get usage statistics for a specific permission' })
  @ApiResponse({
    status: 200,
    description: 'Permission usage statistics',
    type: PermissionUsageStatsDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  getPermissionUsageStats(
    @Param('id', new ParseUUIDPipe({ version: '4' })) permissionId: string,
  ): Promise<PermissionUsageStatsDto> {
    return this.acService.getPermissionUsageStats(permissionId);
  }

  // Deactivate permission (temporary disable) // permission.delete
  // PATCH /access/permissions/:id/deactivate
  @Patch('permissions/:id/deactivate')
  @Permissions(PERMISSIONS.PERMISSION_DEACTIVATE)
  @HttpCode(200)
  @ApiOperation({
    summary: 'Deactivate a permission (temporary disable)',
    description:
      'Temporarily deactivates a permission. Useful for emergency security responses. This does not delete the permission from the system.',
  })
  @ApiResponse({
    status: 200,
    description: 'Permission successfully deactivated',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - permission is already inactive',
  })
  deactivatePermission(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() request: Request,
  ): Promise<PermissionResponseDto> {
    return this.acService.deactivatePermission(id, request);
  }

  // Reactivate permission // permission.activate
  // PATCH /access/permissions/:id/activate
  @Patch('permissions/:id/activate')
  @Permissions(PERMISSIONS.PERMISSION_ACTIVATE)
  @HttpCode(200)
  @ApiOperation({
    summary: 'Reactivate an inactive permission',
    description: 'Reactivates a previously deactivated permission.',
  })
  @ApiResponse({
    status: 200,
    description: 'Permission successfully reactivated',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - permission is already active',
  })
  reactivatePermission(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() request: Request,
  ): Promise<PermissionResponseDto> {
    return this.acService.reactivatePermission(id, request);
  }
  // ============================================================================
  // ROLE ENDPOINTS
  // ============================================================================

  // Create role // role.create
  // POST /access/roles
  @Post('roles')
  @Permissions(PERMISSIONS.ROLE_CREATE)
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a new role' })
  @ApiResponse({
    status: 201,
    description: 'Role successfully created',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 409, description: 'Conflict - role already exists' })
  createRole(
    @Body() dto: CreateRoleDto,
    @Req() request: Request,
  ): Promise<RoleResponseDto> {
    return this.acService.createRole(dto, request);
  }

  // Bulk assign role to staff // role.assign
  // POST /access/roles/bulk-assign// src/access/access.controller.ts

  @Post('roles/bulk-assign')
  @Permissions(PERMISSIONS.ROLE_ASSIGN)
  @HttpCode(200)
  @ApiOperation({ summary: 'Bulk assign role to multiple staff members' })
  @ApiResponse({
    status: 200,
    description: 'Role bulk assignment completed',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden - insufficient permissions or attempting to assign Super Administrator role',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  async bulkAssignRole(
    @Body() dto: BulkAssignRoleDto,
    @Req() request: Request,
  ) {
    return this.acService.bulkAssignRole(dto, request);
  }

  // Find all roles // role.read
  // GET /access/roles
  @Get('roles')
  // @Permissions(PERMISSIONS.ROLE_READ)
  @ApiOperation({ summary: 'Get all roles' })
  @ApiResponse({
    status: 200,
    description: 'List of all roles',
    type: [RoleResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  findAllRoles(): Promise<RoleResponseDto[]> {
    return this.acService.findAllRoles();
  }

  // Get all user assignments (staff with roles)
  // GET /access/user-assignments
  @Get('user-assignments')
  @Permissions(PERMISSIONS.STAFF_READ, PERMISSIONS.ROLE_READ)
  @ApiOperation({
    summary: 'Get all staff role assignments',
    description: 'Returns all staff members with their assigned roles',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all staff role assignments',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async getUserAssignments() {
    return this.acService.getUserAssignments();
  }

  // Find role by ID // role.read
  // GET /access/roles/:id
  @Get('roles/:id')
  @Permissions(PERMISSIONS.ROLE_READ)
  @ApiOperation({ summary: 'Get role by ID' })
  @ApiResponse({
    status: 200,
    description: 'Role details',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  findRoleById(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<RoleResponseDto> {
    return this.acService.findRoleById(id);
  }

  // Get staff members by role // role.read, staff.read
  // GET /access/roles/:id/staff
  @Get('roles/:id/staff')
  @Permissions(PERMISSIONS.ROLE_READ, PERMISSIONS.STAFF_READ)
  @ApiOperation({
    summary: 'Get all staff members assigned to a specific role',
  })
  @ApiResponse({
    status: 200,
    description: 'List of staff members with this role',
    type: StaffByRoleResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  getStaffByRole(
    @Param('id', new ParseUUIDPipe({ version: '4' })) roleId: string,
  ): Promise<StaffByRoleResponseDto> {
    return this.acService.findStaffByRole(roleId);
  }

  // Update role // role.update
  // PATCH /access/roles/:id
  @Patch('roles/:id')
  @Permissions(PERMISSIONS.ROLE_UPDATE)
  @ApiOperation({ summary: 'Update role by ID' })
  @ApiResponse({
    status: 200,
    description: 'Role successfully updated',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  updateRole(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateRoleDto,
    @Req() request: Request,
  ): Promise<RoleResponseDto> {
    return this.acService.updateRole(id, dto, request);
  }

  // Update role permissions // role.update
  // PATCH /access/roles/:id/permissions
  @Patch('roles/:id/permissions')
  @Permissions(PERMISSIONS.ROLE_UPDATE)
  @ApiOperation({ summary: 'Update role permissions' })
  @ApiResponse({
    status: 200,
    description: 'Role permissions successfully updated',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  updateRolePermissions(
    @Param('id', new ParseUUIDPipe({ version: '4' })) roleId: string,
    @Body() dto: UpdateRolePermissionsDto,
    @Req() request: Request,
  ): Promise<RoleResponseDto> {
    return this.acService.updateRolePermissions(roleId, dto, request);
  }

  // Delete role // role.delete
  // DELETE /access/roles/:id
  @Delete('roles/:id')
  @Permissions(PERMISSIONS.ROLE_DELETE)
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete role by ID' })
  @ApiResponse({ status: 204, description: 'Role successfully deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - role is assigned to staff members',
  })
  deleteRole(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() request: Request,
  ): Promise<void> {
    return this.acService.deleteRole(id, request);
  }

  // ============================================================================
  // STAFF-ROLE ASSIGNMENT ENDPOINTS
  // ============================================================================

  // Validate role assignment // role.assign
  // POST /access/staff/:staffId/validate-role-assignment
  @Post('staff/:staffId/validate-role-assignment')
  @Permissions(PERMISSIONS.ROLE_ASSIGN)
  @ApiOperation({
    summary: 'Validate if a role can be assigned to a staff member',
  })
  @ApiResponse({
    status: 200,
    description: 'Validation result',
    type: RoleAssignmentValidationDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member or role not found' })
  validateRoleAssignment(
    @Param('staffId', new ParseUUIDPipe({ version: '4' })) staffId: string,
    @Body() body: { roleId: string },
  ): Promise<RoleAssignmentValidationDto> {
    return this.acService.validateRoleAssignment(staffId, body.roleId);
  }

  // Get staff permissions // staff.read, permission.read
  // GET /access/staff/:staffId/permissions
  @Get('staff/:staffId/permissions')
  @Permissions(PERMISSIONS.STAFF_READ, PERMISSIONS.PERMISSION_READ)
  @ApiOperation({ summary: 'Get all permissions for a specific staff member' })
  @ApiResponse({
    status: 200,
    description: 'Staff permissions',
    type: StaffPermissionsResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  getStaffPermissions(
    @Param('staffId', new ParseUUIDPipe({ version: '4' })) staffId: string,
  ): Promise<StaffPermissionsResponseDto> {
    return this.acService.getStaffPermissions(staffId);
  }

  // Check staff permission // staff.read, permission.read
  // GET /access/staff/:staffId/permissions/:permission/check
  @Get('staff/:staffId/permissions/:permission/check')
  @Permissions(PERMISSIONS.STAFF_READ, PERMISSIONS.PERMISSION_READ)
  @ApiOperation({ summary: 'Check if staff has a specific permission' })
  @ApiResponse({
    status: 200,
    description: 'Permission check result',
    schema: {
      properties: {
        staffId: { type: 'string' },
        permission: { type: 'string' },
        hasPermission: { type: 'boolean' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async checkStaffPermission(
    @Param('staffId') staffId: string,
    @Param('permission') permission: string,
  ) {
    const staffPermissionsResponse =
      await this.acService.getStaffPermissions(staffId);
    const hasPermission =
      Array.isArray(staffPermissionsResponse?.permissions) &&
      staffPermissionsResponse.permissions.some(
        (perm) => perm.name === permission,
      );

    return {
      staffId,
      permission,
      hasPermission,
    };
  }

  // Get role assignment history // staff.read, role.read
  // GET /access/staff/:staffId/role-history
  @Get('staff/:staffId/role-history')
  @Permissions(PERMISSIONS.STAFF_READ, PERMISSIONS.ROLE_READ)
  @ApiOperation({ summary: 'Get role assignment history for a staff member' })
  @ApiResponse({
    status: 200,
    description: 'Role assignment history',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  getRoleAssignmentHistory(
    @Param('staffId', new ParseUUIDPipe({ version: '4' })) staffId: string,
  ) {
    return this.acService.getRoleAssignmentHistory(staffId);
  }

  // Assign role to staff // role.assign
  // PATCH /access/staff/:staffId/role
  @Patch('staff/:staffId/role')
  @Permissions(PERMISSIONS.ROLE_ASSIGN)
  @HttpCode(204)
  @ApiOperation({ summary: 'Assign role to staff member' })
  @ApiResponse({
    status: 204,
    description: 'Role successfully assigned to staff member',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member or role not found' })
  assignRoleToStaff(
    @Param('staffId', new ParseUUIDPipe({ version: '4' })) staffId: string,
    @Body() dto: AssignRoleToStaffDto,
    @Req() request: Request,
  ): Promise<void> {
    return this.acService.assignRoleToStaff(staffId, dto, request);
  }
}
