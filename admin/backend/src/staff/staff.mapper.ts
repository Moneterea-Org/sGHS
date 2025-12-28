import { Prisma, StaffStatus } from '../../prisma/generated';
import {
  MinimalPermissionDto,
  MinimalRoleDto,
  StaffListItemDto,
  type StaffResponseDto,
} from './dto/staff.dto';

// Define type for Staff with full Role included
type StaffWithRole = Prisma.StaffGetPayload<{
  include: {
    role: {
      include: {
        permissions: {
          include: {
            permission: true;
          };
        };
      };
    };
  };
}>;

// Define type for minimal staff list data with permissions
type StaffListItem = Prisma.StaffGetPayload<{
  select: {
    id: true;
    firstName: true;
    lastName: true;
    email: true;
    phone: true;
    status: true;
    profileImage: true;
    lastLogin: true;
    createdAt: true;
    role: {
      select: {
        id: true;
        name: true;
        type: true;
        status: true;
        permissions: {
          select: {
            permission: {
              select: {
                id: true;
                name: true;
                value: true;
                resource: true;
                action: true;
              };
            };
          };
        };
      };
    };
  };
}>;

export class StaffMapper {
  // CONVERT PRISMA STAFF TO MINIMAL LIST DTO

  static toListItemDto(staff: StaffListItem): StaffListItemDto {
    return {
      id: staff.id,
      firstName: staff.firstName,
      lastName: staff.lastName,
      email: staff.email,
      phone: staff.phone ?? undefined,
      status: this.mapStatusToFrontend(staff.status),
      role: staff.role ? this.toMinimalRoleDto(staff.role) : undefined,
      profileImage: staff.profileImage ?? undefined,
      lastLogin: staff.lastLogin?.toISOString(),
      createdAt: staff.createdAt.toISOString(),
    };
  }

  // CONVERT PRISMA STAFF TO FULL FRONTEND DTO

  static toResponseDto(staff: StaffWithRole): StaffResponseDto {
    return {
      // Basic Info
      id: staff.id,
      firstName: staff.firstName,
      lastName: staff.lastName,
      middleName: staff.middleName ?? undefined,
      email: staff.email,
      phone: staff.phone ?? undefined,
      address: staff.address ?? undefined,

      // Role & Department
      status: this.mapStatusToFrontend(staff.status),
      roleId: staff.roleId ?? '',
      role: staff.role ? this.toRoleDto(staff.role) : undefined,

      // Emergency Contact
      emergencyContact: staff.emergencyContactName
        ? {
            name: staff.emergencyContactName,
            relationship: staff.emergencyContactRelationship ?? undefined,
            phone: staff.emergencyContactPhone ?? undefined,
          }
        : undefined,

      // Employment Details
      employmentDetails: {
        employeeId: staff.employeeId ?? undefined,
        hireDate: staff.hireDate?.toISOString(),
        salary:
          staff.salary !== undefined && staff.salary !== null
            ? Number(staff.salary)
            : undefined,
        contractType: staff.contractType ?? undefined,
        workLocation: staff.workLocation ?? undefined,
      },

      // Profile
      profileImage: staff.profileImage ?? undefined,
      bio: staff.bio ?? undefined,

      // Security Info
      securityInfo: {
        twoFactorEnabled: staff.twoFactorEnabled,
        lastPasswordChange: staff.lastPasswordChange?.toISOString(),
        passwordExpiry: staff.passwordExpiry?.toISOString(),
        failedLoginAttempts: staff.failedLoginAttempts,
        accountLocked: staff.accountLocked,
      },

      // Performance Metrics
      performanceMetrics: {
        totalLogins: staff.totalLogins,
        averageSessionDuration: staff.averageSessionDuration ?? undefined,
        tasksCompleted: staff.tasksCompleted,
        complianceScore: staff.complianceScore,
        lastPerformanceReview: staff.lastPerformanceReview?.toISOString(),
        rating: staff.performanceRating ?? undefined,
      },

      // Tracking
      lastLogin: staff.lastLogin?.toISOString(),
      createdAt: staff.createdAt.toISOString(),
      updatedAt: staff.updatedAt ? staff.updatedAt.toISOString() : '',
      createdBy: staff.createdBy,
    };
  }

  // CONVERT PRISMA ROLE TO MINIMAL DTO (with permissions)

  private static toMinimalRoleDto(role: {
    id: string;
    name: string;
    type: string;
    status: string;
    permissions: {
      permission: {
        id: string;
        name: string;
        value: string;
        resource: string;
        action: string;
      };
    }[];
  }): MinimalRoleDto {
    return {
      id: role.id,
      name: role.name,
      type: role.type,
      status: role.status,
      permissions: role.permissions.map((rp) =>
        this.toMinimalPermissionDto(rp.permission),
      ),
    };
  }

  // CONVERT PRISMA PERMISSION TO MINIMAL DTO

  private static toMinimalPermissionDto(permission: {
    id: string;
    name: string;
    value: string;
    resource: string;
    action: string;
  }): MinimalPermissionDto {
    return {
      id: permission.id,
      name: permission.name,
      value: permission.value,
      resource: permission.resource,
      action: permission.action,
    };
  }

  // CONVERT PRISMA ROLE TO FULL FRONTEND DTO

  private static toRoleDto(role: {
    id: string;
    name: string;
    description: string | null;
    type: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    permissions: {
      permission: {
        id: string;
        name: string;
        value: string;
        resource: string;
        action: string;
        category: string | null;
        riskLevel: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
      };
    }[];
  }) {
    return {
      id: role.id,
      name: role.name,
      description: role.description ?? undefined,
      type: role.type,
      status: role.status,
      createdAt: role.createdAt.toISOString(),
      updatedAt: role.updatedAt.toISOString(),
      permissions: role.permissions.map((rp) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        value: rp.permission.value,
        resource: rp.permission.resource,
        action: rp.permission.action,
        category: rp.permission.category ?? undefined,
        riskLevel: rp.permission.riskLevel,
        status: rp.permission.status,
        createdAt: rp.permission.createdAt.toISOString(),
        updatedAt: rp.permission.updatedAt.toISOString(),
      })),
    };
  }

  // MAP PRISMA ENUM TO FRONTEND STRINGS

  private static mapStatusToFrontend(status: StaffStatus): string {
    const mapping: Record<StaffStatus, string> = {
      [StaffStatus.ACTIVE]: 'active',
      [StaffStatus.INACTIVE]: 'inactive',
      [StaffStatus.SUSPENDED]: 'suspended',
      [StaffStatus.PENDING_APPROVAL]: 'pending_approval',
    };
    return mapping[status];
  }

  // CONVERT FRONTEND STRINGS TO PRISMA ENUM

  static frontendStatusToPrisma(status: string): StaffStatus {
    const mapping: Record<string, StaffStatus> = {
      active: StaffStatus.ACTIVE,
      inactive: StaffStatus.INACTIVE,
      suspended: StaffStatus.SUSPENDED,
      pending_approval: StaffStatus.PENDING_APPROVAL,
    };
    return mapping[status] ?? StaffStatus.PENDING_APPROVAL;
  }
}
