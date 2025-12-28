import {
  BadRequestException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request } from 'express';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import {
  PermissionResponseDto,
  CreateRoleDto,
  UpdateRoleDto,
  RoleResponseDto,
  UpdateRolePermissionsDto,
  AssignRoleToStaffDto,
  RoleAssignmentValidationDto,
  StaffPermissionsResponseDto,
  BulkAssignRoleDto,
  PermissionUsageStatsDto,
} from './dto/access-control.dto';
import { AccessControlMapper } from './access-control.mapper';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { Prisma } from '../../prisma/generated';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

@Injectable()
export class AccessControlService {
  constructor(
    private prisma: PrismaService,
    private auditLogsService: AuditLogsService,
  ) { }

  /**
   * Creates a new role and logs the action.
   * @param dto The data transfer object containing role details.
   * @param request The express request object for IP/User-Agent extraction.
   * @returns The created role as a RoleResponseDto.
   */
  async createRole(
    dto: CreateRoleDto,
    request: Request,
  ): Promise<RoleResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const staffId = (request.user as { sub: string })?.sub;

    try {
      // Check if role name already exists
      const existingRole = await this.prisma.role.findFirst({
        where: { name: dto.name },
      });

      if (existingRole) {
        throw new ConflictException(
          `Role with name '${dto.name}' already exists.`,
        );
      }

      // Validate permissions if provided
      if (dto.permissionIds && dto.permissionIds.length > 0) {
        const permissions = await this.prisma.permission.findMany({
          where: {
            id: {
              in: dto.permissionIds,
            },
          },
        });

        // Check if all provided permission IDs exist
        if (permissions.length !== dto.permissionIds.length) {
          const foundIds = permissions.map((p) => p.id);
          const missingIds = dto.permissionIds.filter(
            (id) => !foundIds.includes(id),
          );

          throw new NotFoundException(
            `The following permission IDs were not found: ${missingIds.join(', ')}`,
          );
        }

        // Check if all permissions are Active
        const inactivePermissions = permissions.filter(
          (p) => p.status !== 'Active',
        );

        if (inactivePermissions.length > 0) {
          const inactiveNames = inactivePermissions.map(
            (p) => `${p.name} (${p.status})`,
          );

          throw new BadRequestException(
            `Cannot assign inactive permissions to role. The following permissions are not active: ${inactiveNames.join(', ')}`,
          );
        }
      }

      const role = await this.prisma.$transaction(async (tx) => {
        const newRole = await tx.role.create({
          data: {
            name: dto.name,
            description: dto.description,
            status: dto.status || 'Pending',
            type: 'Custom', // All API-created roles are Custom
            createdBy: staffId,
            updatedBy: staffId,
          },
        });

        // Assign permissions if provided
        if (dto.permissionIds && dto.permissionIds.length > 0) {
          await tx.roleOnPermission.createMany({
            data: dto.permissionIds.map((permissionId) => ({
              roleId: newRole.id,
              permissionId,
              assignedAt: new Date(),
            })),
          });
        }

        return await tx.role.findUnique({
          where: { id: newRole.id },
          include: {
            staff: {
              include: {
                roleAssigner: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
              },
            },
            permissions: {
              include: {
                permission: true,
              },
            },
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                status: true,
              },
            },
            updater: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                status: true,
              },
            },
          },
        });
      });

      if (!role) {
        throw new InternalServerErrorException('Failed to create role.');
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_CREATE',
        description: `Created new custom role '${role.name}' with ${dto.permissionIds?.length || 0} active permissions.`,
        resource: 'role',
        resourceId: role.id,
        ipAddress,
        userAgent,
        status: 'success',
      });

      return AccessControlMapper.toRoleResponseDto(role);
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_CREATE',
          description: `Failed to create role '${dto.name}': ${error.message}`,
          resource: 'role',
          resourceId: undefined,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_CREATE',
          description: `Failed to create role '${dto.name}': Role name already exists.`,
          resource: 'role',
          resourceId: undefined,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw new ConflictException(
          `Role with name '${dto.name}' already exists.`,
        );
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_CREATE',
        description: `Failed to create role '${dto.name}': ${error instanceof Error ? error.message : 'Unknown error'}.`,
        resource: 'role',
        resourceId: undefined,
        ipAddress,
        userAgent,
        status: 'failed',
      });

      throw new InternalServerErrorException('Failed to create role.');
    }
  }

  /**
   * Retrieves all roles.
   * @returns An array of RoleResponseDto.
   */
  async findAllRoles(): Promise<RoleResponseDto[]> {
    const roles = await this.prisma.role.findMany({
      include: {
        staff: {
          include: {
            roleAssigner: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        permissions: {
          include: {
            permission: true,
          },
        },
        creator: true,
        updater: true,
      },
      orderBy: { name: 'asc' },
    });

    return roles.map((role) => AccessControlMapper.toRoleResponseDto(role));
  }

  /**
   * Retrieves a single role by ID.
   * @param id The ID of the role.
   * @returns The role as a RoleResponseDto.
   */
  async findRoleById(id: string): Promise<RoleResponseDto> {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        staff: {
          include: {
            roleAssigner: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        permissions: {
          include: {
            permission: {
              select: {
                id: true,
                name: true,
                value: true,
                resource: true,
                action: true,
                description: true,
              },
            },
          },
        },
        creator: true,
        updater: true,
      },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return AccessControlMapper.toRoleResponseDto(role);
  }

  /**
   * Updates a role's details and logs the action.
   * @param id The ID of the role to update.
   * @param dto The data transfer object containing updated role details.
   * @param request The express request object for IP/User-Agent extraction.
   * @returns The updated role as a RoleResponseDto.
   */
  async updateRole(
    id: string,
    dto: UpdateRoleDto,
    request: Request,
  ): Promise<RoleResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const staffId = (request.user as { sub: string })?.sub;

    try {
      // First check if role exists
      const existingRole = await this.prisma.role.findUnique({
        where: { id },
      });

      if (!existingRole) {
        throw new NotFoundException(`Role with ID '${id}' not found.`);
      }

      // CRITICAL: Prevent modification of System roles
      if (existingRole.type === 'System') {
        throw new ForbiddenException(
          `Cannot modify System role '${existingRole.name}'. System roles are protected and can only be modified through system processes.`,
        );
      }

      // Check if role name is being changed and if it conflicts
      if (dto.name && dto.name !== existingRole.name) {
        const roleWithSameName = await this.prisma.role.findFirst({
          where: {
            name: dto.name,
            id: { not: id }, // Exclude current role
          },
        });

        if (roleWithSameName) {
          throw new ConflictException(
            `Role with name '${dto.name}' already exists.`,
          );
        }
      }

      // SECURITY: Prevent deactivating a role that has active staff members
      if (dto.status === 'Inactive') {
        const activeStaffCount = await this.prisma.staff.count({
          where: {
            roleId: id,
            status: 'ACTIVE',
            deactivatedAt: null,
          },
        });

        if (activeStaffCount > 0) {
          throw new BadRequestException(
            `Cannot deactivate role '${existingRole.name}' because ${activeStaffCount} active staff member(s) are currently assigned to it. Please reassign these staff members first.`,
          );
        }
      }

      // Perform the update
      const updatedRole = await this.prisma.role.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          status: dto.status,
          updatedBy: staffId,
          updatedAt: new Date(),
        },
        include: {
          staff: {
            include: {
              roleAssigner: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          permissions: {
            include: {
              permission: {
                select: {
                  id: true,
                  name: true,
                  value: true,
                  resource: true,
                  action: true,
                  description: true,
                  category: true,
                  riskLevel: true,
                  status: true,
                  type: true,
                },
              },
            },
          },
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              status: true,
            },
          },
          updater: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              status: true,
            },
          },
        },
      });

      // Build change description for audit log
      const changes: string[] = [];
      if (dto.name && dto.name !== existingRole.name) {
        changes.push(`name: '${existingRole.name}' → '${dto.name}'`);
      }
      if (
        dto.description !== undefined &&
        dto.description !== existingRole.description
      ) {
        changes.push(`description updated`);
      }
      if (dto.status && dto.status !== existingRole.status) {
        changes.push(`status: '${existingRole.status}' → '${dto.status}'`);
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_UPDATE',
        description: `Updated role '${updatedRole.name}' (ID: ${id}). Changes: ${changes.join(', ') || 'none'}`,
        resource: 'role',
        resourceId: id,
        ipAddress,
        userAgent,
        status: 'success',
      });

      return AccessControlMapper.toRoleResponseDto(updatedRole);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ForbiddenException ||
        error instanceof ConflictException
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_UPDATE',
          description: `Failed to update role ID '${id}': ${error.message}`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_UPDATE',
          description: `Failed to update role ID '${id}': Role not found.`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw new NotFoundException(`Role with ID '${id}' not found.`);
      }

      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_UPDATE',
          description: `Failed to update role '${dto.name}': Role name already exists.`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw new ConflictException(
          `Role with name '${dto.name}' already exists.`,
        );
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_UPDATE',
        description: `Failed to update role ID '${id}': ${error instanceof Error ? error.message : 'Unknown error'}.`,
        resource: 'role',
        resourceId: id,
        ipAddress,
        userAgent,
        status: 'failed',
      });

      throw new InternalServerErrorException('Failed to update role.');
    }
  }

  /**
   * Deletes a role and logs the action.
   * @param id The ID of the role to delete.
   * @param request The express request object for IP/User-Agent extraction.
   */
  async deleteRole(id: string, request: Request): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const staffId = (request.user as { sub: string })?.sub;

    try {
      await this.prisma.$transaction(async (tx) => {
        // 1. First, check if role exists with related data
        const role = await tx.role.findUnique({
          where: { id },
          include: {
            staff: {
              select: { id: true },
              take: 1, // Just check if any exist
            },
            permissions: {
              take: 1, // Just check if any exist
            },
          },
        });

        if (!role) {
          throw new NotFoundException(`Role with ID '${id}' not found.`);
        }

        // 2. Check if it's a system role (prevent deletion)
        if (role.type === 'System') {
          throw new BadRequestException('System roles cannot be deleted.');
        }

        // 3. Check if role is assigned to any staff members
        if (role.staff.length > 0) {
          throw new ConflictException(
            `Role '${role.name}' is assigned to ${role.staff.length} staff member(s). Please reassign staff before deleting.`,
          );
        }

        // 4. Delete related records first (in correct order)

        // Delete role-permission relationships
        await tx.roleOnPermission.deleteMany({
          where: { roleId: id },
        });

        // Remove role assignment from staff
        await tx.staff.updateMany({
          where: { roleId: id },
          data: { roleId: null },
        });

        // 5. Now delete the role
        await tx.role.delete({ where: { id } });

        // 6. Log successful deletion
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_DELETE',
          description: `Deleted role '${role.name}' (ID: ${id}).`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'success',
        });
      });
    } catch (error) {
      // Handle specific error types with proper logging
      if (error instanceof NotFoundException) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_DELETE',
          description: `Failed to delete role ID '${id}': Role not found.`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      if (error instanceof BadRequestException) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_DELETE',
          description: `Failed to delete role ID '${id}': ${error.message}`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      if (error instanceof ConflictException) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_DELETE',
          description: `Failed to delete role ID '${id}': ${error.message}`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      // Handle Prisma foreign key constraint errors
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2003'
      ) {
        const conflictError = new ConflictException(
          'Cannot delete role because it is still referenced by other records. Please remove all staff assignments and permission associations first.',
        );
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_DELETE',
          description: `Failed to delete role ID '${id}': Role has existing references.`,
          resource: 'role',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw conflictError;
      }

      // Generic error handling
      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_DELETE',
        description: `Failed to delete role ID '${id}': ${error instanceof Error ? error.message : 'Unknown error'}.`,
        resource: 'role',
        resourceId: id,
        ipAddress,
        userAgent,
        status: 'failed',
      });

      // Don't expose internal errors, throw generic message
      throw new InternalServerErrorException('Failed to delete role.');
    }
  }

  /**
   * Retrieves all permissions.
   * @returns An array of PermissionResponseDto.
   */
  async findAllPermissions(): Promise<PermissionResponseDto[]> {
    const permissions = await this.prisma.permission.findMany({
      include: {
        roles: {
          select: {
            roleId: true,
            permissionId: true,
            assignedAt: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return permissions.map((permission) =>
      AccessControlMapper.toPermissionResponseDto(permission),
    );
  }

  /**
   * Deactivate a permission and logs the action.
   * @param id The ID of the permission to deactivate.
   * @param request The express request object for IP/User-Agent extraction.
   */
  async deactivatePermission(
    id: string,
    request: Request,
  ): Promise<PermissionResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const staffId = (request.user as { sub: string })?.sub;

    try {
      // Step 1: Fetch permission with relationships
      const permission = await this.prisma.permission.findUnique({
        where: { id },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  staff: {
                    where: { deactivatedAt: null },
                  },
                },
              },
            },
          },
        },
      });

      if (!permission) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'PERMISSION_DEACTIVATE',
          description: `Failed to deactivate permission ID '${id}': Permission not found.`,
          resource: 'permission',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw new NotFoundException(`Permission with ID '${id}' not found.`);
      }

      // Step 3: Deactivate permission (set status to Inactive instead of deleting)
      const deactivatedPermission = await this.prisma.permission.update({
        where: { id },
        data: {
          status: 'Inactive',
          updatedAt: new Date(),
        },
        include: { roles: true },
      });

      // Step 4: Create audit log
      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'PERMISSION_DEACTIVATE',
        description: `Deactivated custom permission '${permission.value}' (${permission.name}).`,
        resource: 'permission',
        resourceId: id,
        ipAddress,
        userAgent,
        status: 'success',
      });

      return AccessControlMapper.toPermissionResponseDto(deactivatedPermission);
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (error instanceof PrismaClientKnownRequestError) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'PERMISSION_DEACTIVATE',
          description: `Failed to deactivate permission ID '${id}': Database error ${error.code}.`,
          resource: 'permission',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw new InternalServerErrorException('Database error occurred.');
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'PERMISSION_DEACTIVATE',
        description: `Failed to deactivate permission ID '${id}': ${error instanceof Error ? error.message : 'Unknown error'
          }.`,
        resource: 'permission',
        resourceId: id,
        ipAddress,
        userAgent,
        status: 'failed',
      });
      throw new InternalServerErrorException(
        'Failed to deactivate permission.',
      );
    }
  }

  // Reactivate a permission and logs the action.
  async reactivatePermission(
    id: string,
    request: Request,
  ): Promise<PermissionResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const staffId = (request.user as { sub: string })?.sub;

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const permission = await tx.permission.findUnique({
          where: { id },
          include: { roles: true },
        });

        if (!permission) {
          throw new NotFoundException(`Permission with ID '${id}' not found.`);
        }

        if (permission.status === 'Active') {
          throw new BadRequestException(
            `Permission '${permission.name}' is already active.`,
          );
        }

        const updated = await tx.permission.update({
          where: { id },
          data: {
            status: 'Active',
            updatedAt: new Date(),
          },
          include: { roles: true },
        });

        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'PERMISSION_REACTIVATE',
          description: `Reactivated permission '${permission.name}' (ID: ${id}).`,
          resource: 'permission',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'success',
        });

        return updated;
      });

      return AccessControlMapper.toPermissionResponseDto(result);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'PERMISSION_REACTIVATE',
          description: `Failed to reactivate permission ID '${id}': ${error.message}`,
          resource: 'permission',
          resourceId: id,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to reactivate permission.',
      );
    }
  }

  /**
   * Updates the permissions assigned to a role and logs the action.
   * @param roleId The ID of the role to update.
   * @param dto The data transfer object containing the new set of permission IDs.
   * @param request The express request object for IP/User-Agent extraction.
   * @returns The updated role as a RoleResponseDto.
   */
  async updateRolePermissions(
    roleId: string,
    dto: UpdateRolePermissionsDto,
    request: Request,
  ): Promise<RoleResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const staffId = (request.user as { sub: string })?.sub;

    try {
      // Validate that all permissions exist and are Active
      if (dto.permissionIds.length > 0) {
        const permissions = await this.prisma.permission.findMany({
          where: {
            id: {
              in: dto.permissionIds,
            },
          },
        });

        // Check if all provided permission IDs exist
        if (permissions.length !== dto.permissionIds.length) {
          const foundIds = permissions.map((p) => p.id);
          const missingIds = dto.permissionIds.filter(
            (id) => !foundIds.includes(id),
          );

          throw new NotFoundException(
            `The following permission IDs were not found: ${missingIds.join(', ')}`,
          );
        }

        // Check if all permissions are Active
        const inactivePermissions = permissions.filter(
          (p) => p.status !== 'Active',
        );

        if (inactivePermissions.length > 0) {
          const inactiveNames = inactivePermissions.map(
            (p) => `${p.name} (${p.status})`,
          );

          throw new BadRequestException(
            `Cannot assign inactive permissions to role. The following permissions are not active: ${inactiveNames.join(', ')}`,
          );
        }
      }

      const role = await this.prisma.$transaction(async (tx) => {
        const existingRole = await tx.role.findUnique({
          where: { id: roleId },
          include: {
            staff: true,
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        });

        if (!existingRole) {
          throw new NotFoundException(`Role with ID '${roleId}' not found.`);
        }

        // Prevent modifying System roles
        if (existingRole.type === 'System') {
          throw new ForbiddenException(
            `Cannot modify permissions of System role '${existingRole.name}'. System roles are protected.`,
          );
        }

        // Prevent modifying inactive roles
        if (existingRole.status !== 'Active') {
          throw new BadRequestException(
            `Cannot modify permissions of ${existingRole.status.toLowerCase()} role. Only active roles can be modified.`,
          );
        }

        // Replace existing permissions
        await tx.roleOnPermission.deleteMany({ where: { roleId } });

        if (dto.permissionIds.length > 0) {
          await tx.roleOnPermission.createMany({
            data: dto.permissionIds.map((permissionId) => ({
              roleId,
              permissionId,
              assignedAt: new Date(),
            })),
          });
        }

        // Update the role's updatedBy field
        await tx.role.update({
          where: { id: roleId },
          data: {
            updatedBy: staffId,
          },
        });

        return await tx.role.findUnique({
          where: { id: roleId },
          include: {
            staff: {
              include: {
                roleAssigner: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
              },
            },
            permissions: {
              include: {
                permission: true,
              },
            },
            creator: true,
            updater: true,
          },
        });
      });

      if (!role) {
        throw new NotFoundException(`Role with ID '${roleId}' not found.`);
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_PERMISSIONS_UPDATE',
        description: `Updated permissions for role '${role.name}' (${role.id}). Assigned ${dto.permissionIds.length} active permissions.`,
        resource: 'role',
        resourceId: roleId,
        ipAddress,
        userAgent,
        status: 'success',
      });

      return AccessControlMapper.toRoleResponseDto(role);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      ) {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'ROLE_PERMISSIONS_UPDATE',
          description: `Failed to update permissions for role ID '${roleId}': ${error.message}`,
          resource: 'role',
          resourceId: roleId,
          ipAddress,
          userAgent,
          status: 'failed',
        });
        throw error;
      }

      await this.auditLogsService.createAuditLog({
        staffId,
        action: 'ROLE_PERMISSIONS_UPDATE',
        description: `Failed to update permissions for role ID '${roleId}': ${error instanceof Error ? error.message : 'Unknown error'}.`,
        resource: 'role',
        resourceId: roleId,
        ipAddress,
        userAgent,
        status: 'failed',
      });

      throw new InternalServerErrorException(
        'Failed to update role permissions.',
      );
    }
  }

  /**
   * Assigns a role to a staff member and logs the action.
   * @param staffId The ID of the staff member.
   * @param dto The data transfer object containing the role ID.
   * @param request The express request object for IP/User-Agent extraction.
   */ async assignRoleToStaff(
    staffId: string,
    dto: AssignRoleToStaffDto,
    request: Request,
  ): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const currentStaffId = (request.user as { sub: string })?.sub;

    try {
      // Get the staff member being updated
      const staff = await this.prisma.staff.findUnique({
        where: { id: staffId },
        include: {
          role: true,
        },
      });

      if (!staff) {
        throw new NotFoundException(
          `Staff member with ID ${staffId} not found`,
        );
      }

      // CRITICAL: Prevent changing Super Administrator's role
      if (
        staff.role?.name === 'Super Administrator' &&
        staff.role?.type === 'System'
      ) {
        await this.auditLogsService.createAuditLog({
          staffId: currentStaffId,
          action: 'ROLE_ASSIGN',
          description: `Blocked attempt to change Super Administrator role for staff ${staff.email}. Super Administrator role cannot be changed.`,
          resource: 'staff',
          resourceId: staffId,
          ipAddress,
          userAgent,
          status: 'failed',
        });

        throw new ForbiddenException(
          'Cannot change the role of a Super Administrator. This is a protected account for system security.',
        );
      }

      // CRITICAL: Prevent assigning Super Administrator role via API
      const newRole = await this.prisma.role.findUnique({
        where: { id: dto.roleId },
      });

      if (!newRole) {
        throw new NotFoundException(`Role with ID ${dto.roleId} not found`);
      }

      if (newRole.name === 'Super Administrator' && newRole.type === 'System') {
        await this.auditLogsService.createAuditLog({
          staffId: currentStaffId,
          action: 'ROLE_ASSIGN',
          description: `Blocked attempt to assign Super Administrator role to staff ${staff.email}. Super Administrator role cannot be assigned via API.`,
          resource: 'staff',
          resourceId: staffId,
          ipAddress,
          userAgent,
          status: 'failed',
        });

        throw new ForbiddenException(
          'Cannot assign Super Administrator role via API. Super Administrator can only be created through bootstrap process.',
        );
      }

      // Check if staff is deactivated
      if (staff.status !== 'ACTIVE') {
        throw new BadRequestException(
          `Cannot assign role to ${staff.status.toLowerCase()} staff member`,
        );
      }

      // Check if role is active
      if (newRole.status !== 'Active') {
        throw new BadRequestException(
          `Cannot assign ${newRole.status.toLowerCase()} role to staff member`,
        );
      }

      // Perform the role assignment
      await this.prisma.staff.update({
        where: { id: staffId },
        data: {
          roleId: dto.roleId,
          roleAssignedAt: new Date(),
          roleAssignedBy: currentStaffId,
          updatedBy: currentStaffId,
        },
      });

      await this.auditLogsService.createAuditLog({
        staffId: currentStaffId,
        action: 'ROLE_ASSIGN',
        description: `Assigned role '${newRole.name}' to staff member ${staff.firstName} ${staff.lastName} (${staff.email})`,
        resource: 'staff',
        resourceId: staffId,
        ipAddress,
        userAgent,
        status: 'success',
      });
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }

      await this.auditLogsService.createAuditLog({
        staffId: currentStaffId,
        action: 'ROLE_ASSIGN',
        description: `Failed to assign role: ${error instanceof Error ? error.message : 'Unknown error'}`,
        resource: 'staff',
        resourceId: staffId,
        ipAddress,
        userAgent,
        status: 'failed',
      });

      throw new InternalServerErrorException('Failed to assign role to staff');
    }
  }
  /**
   * Get all permissions for a specific staff member (via their role)
   * @param staffId - The ID of the staff member
   * @returns Array of permissions the staff has access to
   */
  async getStaffPermissions(
    staffId: string,
  ): Promise<StaffPermissionsResponseDto> {
    // Get staff with their role and permissions
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: {
                  select: {
                    id: true,
                    name: true,
                    value: true,
                    resource: true,
                    action: true,
                    description: true,
                    category: true,
                    riskLevel: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!staff) {
      throw new NotFoundException(`Staff with ID '${staffId}' not found.`);
    }

    if (!staff.role) {
      return {
        staff: {
          id: staff.id,
          firstName: staff.firstName,
          lastName: staff.lastName,
          fullName: `${staff.firstName} ${staff.lastName}`,
          email: staff.email,
        },
        role: undefined,
        permissions: [],
        permissionCount: 0,
        permissionsByCategory: {},
        riskLevelSummary: {},
      };
    }

    // Define the permission type explicitly
    type PermissionItem = {
      id: string;
      name: string;
      value: string;
      resource: string;
      action: string;
      description?: string;
      category?: string;
      riskLevel: string;
      status: string;
      assignedAt: string;
    };

    // Extract permissions with explicit type
    const permissions: PermissionItem[] = staff.role.permissions.map((rp) => ({
      id: rp.permission.id,
      name: rp.permission.name,
      value: rp.permission.value,
      resource: rp.permission.resource,
      action: rp.permission.action,
      description: rp.permission.description ?? undefined,
      category: rp.permission.category ?? undefined,
      riskLevel: rp.permission.riskLevel,
      status: rp.permission.status,
      assignedAt: rp.assignedAt.toISOString(),
    }));

    // Group by category with explicit typing
    const permissionsByCategory = permissions.reduce<
      Record<string, PermissionItem[]>
    >((acc, perm) => {
      const category = perm.category || 'Uncategorized';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(perm);
      return acc;
    }, {});

    // Count by risk level
    const riskLevelCounts = permissions.reduce<Record<string, number>>(
      (acc, perm) => {
        acc[perm.riskLevel] = (acc[perm.riskLevel] || 0) + 1;
        return acc;
      },
      {},
    );

    return {
      staff: {
        id: staff.id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        fullName: `${staff.firstName} ${staff.lastName}`,
        email: staff.email,
      },
      role: {
        id: staff.role.id,
        name: staff.role.name,
        description: staff.role.description ?? undefined,
        type: staff.role.type,
        status: staff.role.status,
      },
      permissions,
      permissionsByCategory,
      permissionCount: permissions.length,
      riskLevelSummary: riskLevelCounts,
    };
  }

  /**
   * Get all staff members assigned to a specific role
   * @param roleId - The ID of the role
   * @returns Array of staff members with their basic information
   */
  async findStaffByRole(roleId: string) {
    // Verify role exists
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID '${roleId}' not found.`);
    }

    // Get all staff with this role
    const staff = await this.prisma.staff.findMany({
      where: {
        roleId: roleId,
        deactivatedAt: null, // Only active staff
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        roleAssignedAt: true,
        roleAssignedBy: true,
        roleAssigner: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        roleAssignedAt: 'desc',
      },
    });

    return {
      role: {
        id: role.id,
        name: role.name,
        description: role.description ?? undefined,
        type: role.type,
      },
      staffCount: staff.length,
      staff: staff.map((s) => ({
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        fullName: `${s.firstName} ${s.lastName}`,
        email: s.email,
        status: s.status,
        assignedAt: s.roleAssignedAt?.toISOString() ?? undefined,
        assignedBy: s.roleAssignedBy ?? undefined,
        assignerName: s.roleAssigner
          ? `${s.roleAssigner.firstName} ${s.roleAssigner.lastName}`
          : undefined,
      })),
    };
  }

  /**
   * Retrieves a single permission by ID.
   * @param id The ID of the permission.
   * @returns The permission as a PermissionResponseDto.
   */
  async findPermissionById(id: string): Promise<PermissionResponseDto> {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });

    if (!permission) {
      throw new NotFoundException(`Permission with ID '${id}' not found.`);
    }
    return AccessControlMapper.toPermissionResponseDto({
      ...permission,
    });
  }

  /**
   * Assign a role to multiple staff members at once
   * @param staffIds - Array of staff IDs
   * @param roleId - The role to assign
   * @param request - The HTTP request object
   * @returns Summary of bulk assignment operation
   */
  async bulkAssignRole(dto: BulkAssignRoleDto, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const currentUserId = (request.user as { sub: string })?.sub;

    // Validate inputs
    if (!dto.staffIds || dto.staffIds.length === 0) {
      throw new BadRequestException('At least one staff ID must be provided.');
    }

    if (dto.staffIds.length > 100) {
      throw new BadRequestException(
        'Cannot assign role to more than 100 staff members at once.',
      );
    }

    // Verify role exists
    const role = await this.prisma.role.findUnique({
      where: { id: dto.roleId },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID '${dto.roleId}' not found.`);
    }

    // CRITICAL: Prevent assigning Super Administrator role
    if (role.name === 'Super Administrator' && role.type === 'System') {
      await this.auditLogsService.createAuditLog({
        staffId: currentUserId,
        action: 'ROLE_BULK_ASSIGN',
        description: `Blocked bulk assignment of Super Administrator role.`,
        resource: 'role',
        resourceId: role.id,
        ipAddress,
        userAgent,
        status: 'failed',
      });

      throw new ForbiddenException(
        'Cannot assign Super Administrator role via API.',
      );
    }

    // Check if role is active
    if (role.status !== 'Active') {
      throw new BadRequestException(
        `Cannot assign ${role.status.toLowerCase()} role.`,
      );
    }

    const results = {
      successful: [] as string[],
      failed: [] as { staffId: string; reason: string }[],
      total: dto.staffIds.length,
    };

    // Process each staff member
    for (const staffId of dto.staffIds) {
      try {
        // Verify staff exists
        const staff = await this.prisma.staff.findUnique({
          where: { id: staffId },
          include: { role: true },
        });

        if (!staff) {
          results.failed.push({
            staffId,
            reason: 'Staff member not found',
          });
          continue;
        }

        // CRITICAL: Skip Super Administrators
        if (
          staff.role?.name === 'Super Administrator' &&
          staff.role?.type === 'System'
        ) {
          results.failed.push({
            staffId,
            reason: 'Cannot change Super Administrator role',
          });
          continue;
        }

        if (staff.deactivatedAt) {
          results.failed.push({
            staffId,
            reason: 'Staff member is deactivated',
          });
          continue;
        }

        if (staff.status !== 'ACTIVE') {
          results.failed.push({
            staffId,
            reason: `Staff is ${staff.status.toLowerCase()}`,
          });
          continue;
        }

        // Assign role
        await this.prisma.staff.update({
          where: { id: staffId },
          data: {
            roleId: dto.roleId,
            roleAssignedAt: new Date(),
            roleAssignedBy: currentUserId,
            updatedBy: currentUserId,
          },
        });

        results.successful.push(staffId);
      } catch (error) {
        results.failed.push({
          staffId,
          reason: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Create summary audit log
    await this.auditLogsService.createAuditLog({
      staffId: currentUserId,
      action: 'ROLE_BULK_ASSIGN',
      description: `Bulk assigned role '${role.name}' to ${results.successful.length} staff members (${results.failed.length} failed)`,
      resource: 'role',
      resourceId: role.id,
      ipAddress,
      userAgent,
      status: results.failed.length === 0 ? 'success' : 'failed',
    });

    return {
      role: {
        id: role.id,
        name: role.name,
      },
      results: {
        total: results.total,
        successful: results.successful.length,
        failed: results.failed.length,
        successfulIds: results.successful,
        failures: results.failed,
      },
      message:
        results.failed.length === 0
          ? `Successfully assigned role to all ${results.successful.length} staff members`
          : `Assigned role to ${results.successful.length} staff members, ${results.failed.length} failed`,
    };
  }

  // ANALYTICS & STATISTICS

  /**
   * Get usage statistics for a specific permission
   * @param permissionId - The ID of the permission
   * @returns Statistics about permission usage
   */
  async getPermissionUsageStats(
    permissionId: string,
  ): Promise<PermissionUsageStatsDto> {
    // Verify permission exists
    const permission = await this.prisma.permission.findUnique({
      where: { id: permissionId },
      include: {
        roles: {
          include: {
            role: {
              include: {
                staff: {
                  where: {
                    deactivatedAt: null, // Only active staff
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!permission) {
      throw new NotFoundException(
        `Permission with ID '${permissionId}' not found.`,
      );
    }

    // Calculate statistics
    const rolesWithPermission = permission.roles.length;
    const staffWithPermission = permission.roles.reduce(
      (total, rp) => total + rp.role.staff.length,
      0,
    );

    // Get role distribution
    const roleDistribution = permission.roles.map((rp) => ({
      roleId: rp.role.id,
      roleName: rp.role.name,
      roleType: rp.role.type,
      staffCount: rp.role.staff.length,
      assignedAt: rp.assignedAt.toISOString(),
    }));

    // Get audit log entries for this permission (usage tracking)
    const recentAssignments = await this.prisma.roleOnPermission.findMany({
      where: { permissionId },
      orderBy: { assignedAt: 'desc' },
      take: 10,
      include: {
        role: true,
      },
    });

    return {
      permission: {
        id: permission.id,
        name: permission.name,
        value: permission.value,
        resource: permission.resource,
        action: permission.action,
        category: permission.category,
        riskLevel: permission.riskLevel,
        status: permission.status,
      },
      statistics: {
        rolesWithPermission,
        staffWithPermission,
      },
      roleDistribution,
      recentAssignments: recentAssignments.map((ra) => ({
        roleId: ra.role.id,
        roleName: ra.role.name,
        assignedAt: ra.assignedAt.toISOString(),
      })),
      lastUsed: permission.lastUsed?.toISOString() || undefined,
      usageCount: permission.usageCount || 0,
    };
  }

  // VALIDATION

  /**
   * Validate if a role can be assigned to a staff member
   * Checks for conflicts, restrictions, and business rules
   * @param staffId - The ID of the staff member
   * @param roleId - The ID of the role to assign
   * @returns Validation result with details
   */
  async validateRoleAssignment(
    staffId: string,
    roleId: string,
  ): Promise<RoleAssignmentValidationDto> {
    const warnings: string[] = [];
    const errors: string[] = [];
    let isValid = true;

    // Check if staff exists
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!staff) {
      errors.push(`Staff member with ID '${staffId}' not found.`);
      isValid = false;

      // Return early with all required fields
      return {
        isValid,
        canProceed: false, // Always include canProceed
        errors,
        warnings,
        details: {
          // Always include details (with empty values)
          staff: {
            id: staffId,
            name: 'Unknown',
            email: 'Unknown',
          },
          newRole: {
            id: roleId,
            name: 'Unknown',
            type: 'Custom',
            status: 'Active',
            permissionCount: 0,
            highRiskPermissionCount: 0,
          },
        },
      };
    }

    // Check if staff is active
    if (staff.deactivatedAt) {
      errors.push('Cannot assign role to deactivated staff member.');
      isValid = false;
    }

    if (staff.status !== 'ACTIVE') {
      warnings.push(
        `Staff member status is '${staff.status}'. Consider activating before role assignment.`,
      );
    }

    // Check if role exists
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      errors.push(`Role with ID '${roleId}' not found.`);
      isValid = false;

      return {
        isValid,
        canProceed: false,
        errors,
        warnings,
        details: {
          staff: {
            id: staff.id,
            name: `${staff.firstName} ${staff.lastName}`,
            email: staff.email,
            currentRole: undefined,
          },
          newRole: {
            id: roleId,
            name: 'Unknown',
            type: 'Custom',
            status: 'Active',
            permissionCount: 0,
            highRiskPermissionCount: 0,
          },
        },
      };
    }

    // Check if role is active
    if (role.status !== 'Active') {
      warnings.push(
        `Role '${role.name}' has status '${role.status}'. Ensure this is intentional.`,
      );
    }

    // Check if staff already has this role
    if (staff.roleId === roleId) {
      warnings.push(`Staff member already has role '${role.name}' assigned.`);
    }

    // Check for critical role assignment
    if (role.type === 'System') {
      warnings.push(
        `You are assigning a System role '${role.name}'. This grants significant privileges.`,
      );
    }

    // Check for high-risk permissions in role
    const highRiskPermissions = role.permissions.filter(
      (rp) =>
        rp.permission.riskLevel === 'High' ||
        rp.permission.riskLevel === 'Critical',
    );

    if (highRiskPermissions.length > 0) {
      warnings.push(
        `This role contains ${highRiskPermissions.length} high-risk permission(s). Review carefully:`,
      );
      highRiskPermissions.slice(0, 5).forEach((rp) => {
        warnings.push(`  - ${rp.permission.name} (${rp.permission.riskLevel})`);
      });
    }

    // Check for conflicting permissions
    if (staff.role && role) {
      const currentPermissions = new Set(
        staff.role.permissions.map((rp) => rp.permission.resource),
      );
      const newPermissions = new Set(
        role.permissions.map((rp) => rp.permission.resource),
      );

      if (
        currentPermissions.has('audit') &&
        (newPermissions.has('transactions') || newPermissions.has('payments'))
      ) {
        warnings.push(
          'Potential conflict: Staff has audit permissions and would gain financial operation permissions. Review separation of duties policy.',
        );
      }
    }

    // If errors exist, mark as invalid
    if (errors.length > 0) {
      isValid = false;
    }

    return {
      isValid,
      canProceed: errors.length === 0, // Always present
      errors,
      warnings,
      details: {
        // Always present
        staff: {
          id: staff.id,
          name: `${staff.firstName} ${staff.lastName}`,
          email: staff.email,
          currentRole: undefined,
        },
        newRole: {
          id: role.id,
          name: role.name,
          type: role.type,
          status: role.status,
          permissionCount: role.permissions.length,
          highRiskPermissionCount: highRiskPermissions.length,
        },
      },
    };
  }

  /**
   * Get role assignment history for a staff member
   * This requires an audit log or history table tracking role changes
   * @param staffId - The ID of the staff member
   * @returns Array of role assignment history entries
   */
  async getRoleAssignmentHistory(staffId: string): Promise<{
    staff: {
      id: string;
      firstName: string;
      lastName: string;
      fullName: string;
      email: string;
    };
    currentRole?: {
      id: string;
      name: string;
      assignedAt?: string;
    };
    history: Array<{
      id: string;
      action: string;
      description: string;
      performedBy?: {
        id: string;
        name: string;
        email: string;
      };
      timestamp: string;
      ipAddress?: string;
      status: string;
    }>;
    totalChanges: number;
  }> {
    // Verify staff exists
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        roleId: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        roleAssignedAt: true,
        roleAssignedBy: true,
      },
    });

    if (!staff) {
      throw new NotFoundException(`Staff with ID '${staffId}' not found.`);
    }

    // Get role assignment history from audit logs
    const auditLogs = await this.prisma.auditLog.findMany({
      where: {
        action: 'ROLE_ASSIGN',
        OR: [
          { resource: 'staff', resourceId: staff.id },
          { description: { contains: staff.email } }, // fallback for older logs
        ],
      },
      orderBy: {
        timestamp: 'desc',
      },
      include: {
        Staff: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Parse audit logs to extract role assignment info
    const history = auditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      description: log.description,
      performedBy:
        log.Staff && log.staffId
          ? {
            id: log.staffId,
            name: `${log.Staff.firstName} ${log.Staff.lastName}`,
            email: log.Staff.email,
          }
          : undefined,
      timestamp: log.timestamp.toISOString(),
      ipAddress: log.ipAddress || undefined,
      status: log.status,
    }));

    return {
      staff: {
        id: staff.id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        fullName: `${staff.firstName} ${staff.lastName}`,
        email: staff.email,
      },
      currentRole: staff.role
        ? {
          id: staff.role.id,
          name: staff.role.name,
          assignedAt: staff.roleAssignedAt?.toISOString() ?? undefined,
        }
        : undefined,
      history,
      totalChanges: history.length,
    };
  }

  /**
   * Get all user assignments (staff with roles)
   * Returns staff members who have been assigned roles
   */
  async getUserAssignments() {
    const staffWithRoles = await this.prisma.staff.findMany({
      where: {
        roleId: { not: null }, // Only staff with assigned roles
        deactivatedAt: null, // Only active staff
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        roleId: true,
        roleAssignedAt: true,
        roleAssignedBy: true,
        status: true,
        role: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
          },
        },
      },
      orderBy: {
        roleAssignedAt: 'desc',
      },
    });

    return staffWithRoles.map((staff) => ({
      id: `${staff.id}-${staff.roleId}`, // Composite ID for unique identification
      staffId: staff.id,
      staffName: `${staff.firstName} ${staff.lastName}`,
      staffEmail: staff.email,
      roleId: staff.roleId!,
      roleName: staff.role?.name || 'Unknown Role',
      assignedAt:
        staff.roleAssignedAt?.toISOString() || new Date().toISOString(),
      assignedBy: staff.roleAssignedBy || 'System',
      status: staff.status,
    }));
  }
}
