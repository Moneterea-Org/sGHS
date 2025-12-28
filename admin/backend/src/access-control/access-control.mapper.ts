import { Prisma } from '../../prisma/generated';
import {
  PermissionResponseDto,
  RoleResponseDto,
  PermissionStatus,
  RoleStatus,
  RoleType,
  RiskLevel,
} from './dto/access-control.dto';

// Use Prisma's type helper for accurate role with relations
type RoleWithRelations = Prisma.RoleGetPayload<{
  include: {
    staff: {
      include: {
        roleAssigner: {
          select: {
            id: true;
            firstName: true;
            lastName: true;
            email: true;
          };
        };
      };
    };
    permissions: {
      include: {
        permission: {
          select: {
            id: true;
            name: true;
            value: true;
            resource: true;
            action: true;
            description: true;
          };
        };
      };
    };
    creator: {
      select: {
        id: true;
        firstName: true;
        lastName: true;
        email: true;
        status: true;
      };
    };
    updater: {
      select: {
        id: true;
        firstName: true;
        lastName: true;
        email: true;
        status: true;
      };
    };
  };
}>;

// Use Prisma's type helper for permission with relations
type PermissionWithRelations = Prisma.PermissionGetPayload<{
  include: {
    roles: {
      select: {
        roleId: true;
        permissionId: true;
        assignedAt: true;
      };
    };
  };
}>;

export class AccessControlMapper {
  /**
   * Maps a Prisma Permission model to a PermissionResponseDto.
   */
  static toPermissionResponseDto(
    permission: PermissionWithRelations,
  ): PermissionResponseDto {
    const usageCount =
      typeof (permission as { usageCount?: unknown }).usageCount === 'number'
        ? (permission as { usageCount: number }).usageCount
        : 0;

    const lastUsed =
      permission.lastUsed && permission.lastUsed instanceof Date
        ? permission.lastUsed.toISOString()
        : undefined;

    return {
      id: permission.id,
      name: permission.name,
      value: permission.value,
      resource: permission.resource,
      action: permission.action,
      category: permission.category || '',
      riskLevel: permission.riskLevel as RiskLevel,
      status: permission.status as PermissionStatus,
      assignedRoleCount: permission.roles?.length ?? 0,
      usageCount,
      lastUsed,
      createdAt: permission.createdAt.toISOString(),
      updatedAt: permission.updatedAt.toISOString(),
    };
  }

  /**
   * Maps a Prisma Role model (with counts/relations) to a RoleResponseDto.
   */
  static toRoleResponseDto(role: RoleWithRelations): RoleResponseDto {
    return {
      id: role.id,
      name: role.name,
      description: role.description || undefined,
      type: role.type as RoleType,
      status: role.status as RoleStatus,

      permissions: role.permissions.map((rp) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        value: rp.permission.value,
        resource: rp.permission.resource,
        action: rp.permission.action,
        description: rp.permission.description || undefined,
      })),

      staff: role.staff.map((s) => ({
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        email: s.email,
        status: s.status,
        assignedAt: s.roleAssignedAt?.toISOString(),
        assignedBy: s.roleAssignedBy || undefined,
        assignerName: s.roleAssigner
          ? `${s.roleAssigner.firstName} ${s.roleAssigner.lastName}`
          : undefined,
      })),

      count: {
        staff: role.staff.length,
        permissions: role.permissions.length,
      },

      // Map creator if present
      creator: role.creator
        ? {
            id: role.creator.id,
            firstName: role.creator.firstName,
            lastName: role.creator.lastName,
            email: role.creator.email,
            status: role.creator.status,
          }
        : undefined,

      // Map updater if present
      updater: role.updater
        ? {
            id: role.updater.id,
            firstName: role.updater.firstName,
            lastName: role.updater.lastName,
            email: role.updater.email,
            status: role.updater.status,
          }
        : undefined,

      createdAt: role.createdAt.toISOString(),
      updatedAt: role.updatedAt.toISOString(),
    };
  }
}
