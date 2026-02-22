import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsIn,
  IsArray,
  IsUUID,
  ArrayMinSize,
} from 'class-validator';

export type PermissionStatus = 'Active' | 'Inactive' | 'Deprecated';
export type RoleStatus = 'Active' | 'Pending' | 'Inactive';
export type RoleType = 'System' | 'Custom';
export type RiskLevel = 'Low' | 'Medium' | 'High';

export class PermissionMinimalDto {
  @ApiProperty({ example: 'perm-123' })
  id: string;

  @ApiProperty({ example: 'View Compliance Data' })
  name: string;

  @ApiProperty({ example: 'compliance.view' })
  value: string;

  @ApiProperty({ example: 'compliance' })
  resource: string;

  @ApiProperty({ example: 'view' })
  action: string;

  @ApiPropertyOptional({ example: 'View compliance records and reports' })
  description?: string;
}

// DTO for bulk role assignment
export class BulkAssignRoleDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Role ID to assign',
  })
  @IsNotEmpty()
  @IsUUID('4')
  roleId: string;

  @ApiProperty({
    example: [
      '123e4567-e89b-12d3-a456-426614174001',
      '123e4567-e89b-12d3-a456-426614174002',
    ],
    description: 'Array of staff IDs',
    type: [String],
  })
  @IsNotEmpty()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  staffIds: string[];
}

// Response DTO for a single Role
export class StaffMinimalDto {
  @ApiProperty({ example: 'staff-123' })
  id: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  email: string;

  @ApiProperty({ example: 'Active' })
  status: string;
}

// Response DTO for Staff by Role
export class StaffByRoleResponseDto {
  @ApiProperty()
  role: {
    id: string;
    name: string;
    description?: string;
    type: string;
  };

  @ApiProperty()
  staffCount: number;

  @ApiProperty({ type: [StaffMinimalDto] })
  staff: Array<
    StaffMinimalDto & {
      assignedAt?: string;
      assignedBy?: string;
      assignerName?: string;
    }
  >;
}

// Response DTO for Permission Usage Statistics
export class PermissionUsageStatsDto {
  @ApiProperty()
  permission: {
    id: string;
    name: string;
    value: string;
    resource: string;
    action: string;
    category?: string;
    riskLevel: string;
    status: string;
  };

  @ApiProperty()
  statistics: {
    rolesWithPermission: number;
    staffWithPermission: number;
  };

  @ApiProperty()
  roleDistribution: Array<{
    roleId: string;
    roleName: string;
    roleType: string;
    staffCount: number;
    assignedAt: string;
  }>;

  @ApiPropertyOptional()
  recentAssignments?: Array<{
    roleId: string;
    roleName: string;
    assignedAt: string;
  }>;

  @ApiPropertyOptional()
  lastUsed?: string;

  @ApiProperty()
  usageCount: number;
}

export class BulkAssignmentResultDto {
  @ApiProperty()
  role: {
    id: string;
    name: string;
  };

  @ApiProperty()
  results: {
    total: number;
    successful: number;
    failed: number;
    successfulIds: string[];
    failures: Array<{
      staffId: string;
      reason: string;
    }>;
  };

  @ApiProperty()
  message: string;
}

// Response DTO for Role Assignment Validation
export class RoleAssignmentValidationDto {
  @ApiProperty()
  isValid: boolean;

  @ApiProperty()
  canProceed: boolean;

  @ApiProperty({ type: [String] })
  errors: string[];

  @ApiProperty({ type: [String] })
  warnings: string[];

  @ApiProperty()
  details: {
    staff: {
      id: string;
      name: string;
      email: string;
      currentRole?: {
        id: string;
        name: string;
        permissionCount: number;
      };
    };
    newRole: {
      id: string;
      name: string;
      type: string;
      status: string;
      permissionCount: number;
      highRiskPermissionCount: number;
    };
  };
}

// Response DTO for Staff Permissions
export class StaffPermissionsResponseDto {
  @ApiProperty()
  staff: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
  };

  @ApiPropertyOptional()
  role?: {
    id: string;
    name: string;
    description?: string;
    type: string;
    status: string;
  };

  @ApiProperty({ type: [PermissionMinimalDto] })
  permissions: PermissionMinimalDto[];

  @ApiProperty()
  permissionCount: number;

  @ApiPropertyOptional()
  permissionsByCategory?: Record<string, PermissionMinimalDto[]>;

  @ApiPropertyOptional()
  riskLevelSummary?: Record<string, number>;
}

// Response DTO for a single Permission
export class PermissionResponseDto {
  @ApiProperty({ example: 'perm-123' })
  id: string;

  @ApiProperty({ example: 'View Compliance Data' })
  name: string;

  @ApiProperty({
    example: 'compliance.view',
    description: 'Machine-readable key',
  })
  value: string;

  @ApiProperty({ example: 'compliance' })
  resource: string;

  @ApiProperty({ example: 'view' })
  action: string;

  @ApiProperty({ example: 'Audit Management' })
  category: string;

  @ApiProperty({ enum: ['Low', 'Medium', 'High'], example: 'Low' })
  riskLevel: RiskLevel;

  @ApiProperty({
    enum: ['Active', 'Inactive', 'Deprecated'],
    example: 'Active',
  })
  status: PermissionStatus;

  // Calculated fields
  @ApiProperty({
    example: 3,
    description: 'Number of roles with this permission',
  })
  assignedRoleCount: number;

  @ApiProperty({
    example: 1542,
    description: 'Number of times permission was used',
  })
  usageCount: number;

  @ApiPropertyOptional({
    example: '2024-01-15T10:00:00Z',
    description: 'ISO Date String of last usage',
  })
  lastUsed?: string;

  @ApiProperty({
    example: '2024-01-15T10:00:00Z',
    description: 'ISO Date String',
  })
  createdAt: string;

  @ApiProperty({
    example: '2024-01-15T10:00:00Z',
    description: 'ISO Date String',
  })
  updatedAt: string;
}

// ROLE DTOs
export class RoleResponseDto {
  @ApiProperty({ example: 'role-123' })
  id: string;

  @ApiProperty({ example: 'Compliance Manager' })
  name: string;

  @ApiPropertyOptional({ example: 'Role for managing compliance operations' })
  description?: string;

  @ApiProperty({ enum: ['System', 'Custom'], example: 'Custom' })
  type: RoleType;

  @ApiProperty({ enum: ['Active', 'Pending', 'Inactive'], example: 'Active' })
  status: RoleStatus;

  @ApiProperty({ type: [PermissionMinimalDto] })
  permissions: PermissionMinimalDto[];

  @ApiProperty({ type: [StaffMinimalDto] })
  staff: StaffMinimalDto[];

  @ApiPropertyOptional({
    type: 'object',
    properties: {
      staff: { type: 'number', example: 5 },
      permissions: { type: 'number', example: 12 },
    },
  })
  count?: {
    staff: number;
    permissions: number;
  };

  @ApiPropertyOptional({
    type: StaffMinimalDto,
    description: 'User who created this role',
  })
  creator?: StaffMinimalDto;

  @ApiPropertyOptional({
    type: StaffMinimalDto,
    description: 'User who last updated this role',
  })
  updater?: StaffMinimalDto;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  updatedAt: string;
}

// Request DTO for creating a new Role
export class CreateRoleDto {
  @ApiProperty({ example: 'Compliance Manager', description: 'Role name' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({
    example: 'Role for managing compliance operations',
    description: 'Role description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ['System', 'Custom'], example: 'Custom' })
  @IsOptional()
  @IsString()
  @IsIn(['System', 'Custom'])
  type?: RoleType;

  @ApiPropertyOptional({
    enum: ['Active', 'Pending', 'Inactive'],
    example: 'Active',
  })
  @IsOptional()
  @IsString()
  @IsIn(['Active', 'Pending', 'Inactive'])
  status?: RoleStatus;

  @ApiPropertyOptional({
    type: [String],
    example: ['perm-123', 'perm-456'],
    description: 'IDs of permissions to assign immediately',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @Type(() => String)
  permissionIds?: string[];

  @ApiPropertyOptional({
    example: 'user-123',
    description: 'ID of the user creating this role',
  })
  @IsOptional()
  @IsUUID()
  createdBy?: string;
}

// Request DTO for updating an existing Role
export class UpdateRoleDto {
  @ApiPropertyOptional({ example: 'Senior Compliance Manager' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated role description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ['System', 'Custom'] })
  @IsOptional()
  @IsString()
  @IsIn(['System', 'Custom'])
  type?: RoleType;

  @ApiPropertyOptional({ enum: ['Active', 'Pending', 'Inactive'] })
  @IsOptional()
  @IsString()
  @IsIn(['Active', 'Pending', 'Inactive'])
  status?: RoleStatus;

  @ApiPropertyOptional({
    example: 'user-456',
    description: 'ID of the user updating this role',
  })
  @IsOptional()
  @IsUUID()
  updatedBy?: string;
}

// Request DTO for managing permissions on a role
export class UpdateRolePermissionsDto {
  @ApiProperty({
    type: [String],
    example: ['perm-123', 'perm-456', 'perm-789'],
    description:
      'The complete list of permission IDs that should be on the role',
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @Type(() => String)
  permissionIds: string[]; // The complete list of permission IDs that should be on the role
}

// STAFF ASSIGNMENT DTOs
export class AssignRoleToStaffDto {
  @ApiProperty({
    example: 'role-123',
    description: 'UUID of the role to assign to the staff member',
  })
  @IsNotEmpty()
  @IsUUID()
  roleId: string;

  // Note: staffId is passed in the URL parameter
}

export class UserAssignmentResponseDto {
  @ApiProperty({ description: 'Unique identifier for the assignment' })
  id: string;

  @ApiProperty({ description: 'Staff member ID' })
  staffId: string;

  @ApiProperty({ description: 'Full name of the staff member' })
  staffName: string;

  @ApiProperty({ description: 'Email of the staff member' })
  staffEmail: string;

  @ApiProperty({ description: 'Role ID' })
  roleId: string;

  @ApiProperty({ description: 'Name of the assigned role' })
  roleName: string;

  @ApiProperty({ description: 'When the role was assigned' })
  assignedAt: string;

  @ApiProperty({ description: 'Who assigned the role' })
  assignedBy: string;

  @ApiProperty({ description: 'Status of the staff member' })
  status: string;
}
