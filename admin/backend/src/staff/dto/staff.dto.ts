import {
  IsString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  MinLength,
  IsInt,
  IsDecimal,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { DocumentStatus, DocumentType } from '@prisma/client';

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters long' })
  @IsNotEmpty()
  newPassword: string;
}

export enum StaffStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_APPROVAL = 'pending_approval',
}

// Super admin password
export class SuperPasswordDto {
  // Password set during super admin creation
  @ApiProperty()
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters long' })
  @IsNotEmpty()
  superPassword: string;
}

// Initiate New Staff DTO
export class InitiateNewStaffDto {
  @ApiProperty({ example: 'john.doe@sghs.com' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;
}

// Create Staff DTO
export class CreateStaffDto {
  // Existing required fields
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  middleName?: string;

  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'uuid-role-id' })
  @IsNotEmpty()
  roleId: string;

  // Password set during signup
  @ApiProperty()
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters long' })
  @IsNotEmpty()
  password: string;

  // Optional fields
  @ApiProperty({ required: false, example: '+233 24 123 4567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ required: false, example: '123 Independence Avenue, Accra' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ required: false, example: 'Akosua Asante' })
  @IsOptional()
  @IsString()
  emergencyContactName?: string;

  @ApiProperty({ required: false, example: 'Spouse' })
  @IsOptional()
  @IsString()
  emergencyContactRelationship?: string;

  @ApiProperty({ required: false, example: '+233 24 987 6543' })
  @IsOptional()
  @IsString()
  emergencyContactPhone?: string;

  @ApiProperty({ required: false, example: 'EMP-001' })
  @IsOptional()
  @IsString()
  employeeId?: string;

  @ApiProperty({ required: false, example: '2024-01-15T10:00:00Z' })
  @IsOptional()
  @IsString()
  hireDate?: string; // Will convert to DateTime in service

  @ApiProperty({ required: false, example: 'GH₵15,000' })
  @IsOptional()
  @IsInt()
  salary?: number;

  @ApiProperty({ required: false, example: 'Full-time' })
  @IsOptional()
  @IsString()
  contractType?: string;

  @ApiProperty({ required: false, example: 'Head Office, Accra' })
  @IsOptional()
  @IsString()
  workLocation?: string;

  @ApiProperty({ required: false, example: '/avatars/john.jpg' })
  @IsOptional()
  @IsString()
  profileImage?: string;

  @ApiProperty({
    required: false,
    example: 'Experienced operations administrator...',
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

// Update Staff DTO
export class UpdateStaffDto {
  // Basic Info
  @ApiProperty({ example: 'Kwame', required: false })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  firstName?: string;

  @ApiProperty({ example: 'Sahabia', required: false })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Last name must be at least 2 characters' })
  lastName?: string;

  @ApiProperty({ example: 'Abena', required: false })
  @IsOptional()
  @IsString()
  middleName?: string;

  @ApiProperty({ example: '+233 24 123 4567', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: '123 Independence Avenue, Accra', required: false })
  @IsOptional()
  @IsString()
  address?: string;

  // Role & Department
  @ApiProperty({ example: 'uuid-role-id', required: false })
  @IsOptional()
  @IsString()
  roleId?: string;

  @ApiProperty({
    enum: StaffStatus,
    example: StaffStatus.ACTIVE,
    required: false,
  })
  @IsOptional()
  @IsEnum(StaffStatus, { message: 'Invalid status' })
  status?: StaffStatus;

  // Emergency Contact
  @ApiProperty({ example: 'Akosua Asante', required: false })
  @IsOptional()
  @IsString()
  emergencyContactName?: string;

  @ApiProperty({ example: 'Spouse', required: false })
  @IsOptional()
  @IsString()
  emergencyContactRelationship?: string;

  @ApiProperty({ example: '+233 24 987 6543', required: false })
  @IsOptional()
  @IsString()
  emergencyContactPhone?: string;

  // Employment Details
  @ApiProperty({ example: 'EMP-001', required: false })
  @IsOptional()
  @IsString()
  employeeId?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z', required: false })
  @IsOptional()
  @IsString()
  hireDate?: string;

  @ApiProperty({ example: 'GH₵15,000', required: false })
  @IsOptional()
  @IsDecimal()
  salary?: number;

  @ApiProperty({ example: 'Full-time', required: false })
  @IsOptional()
  @IsString()
  contractType?: string;

  @ApiProperty({ example: 'Head Office, Accra', required: false })
  @IsOptional()
  @IsString()
  workLocation?: string;

  // Profile
  // @ApiProperty({ example: '/avatars/kwame.jpg', required: false })
  // @IsOptional()
  // @IsString()
  // profileImage?: string;

  @ApiProperty({
    example: 'Experienced operations administrator with 8+ years...',
    required: false,
  })
  @IsOptional()
  @IsString()
  bio?: string;

  // Security
  // @ApiProperty({ example: true, required: false })
  // @IsOptional()
  // @IsBoolean()
  // twoFactorEnabled?: boolean;

  // Performance
  // @ApiProperty({ example: 98, required: false })
  // @IsOptional()
  // @IsNumber()
  // @Min(0)
  // @Max(100)
  // complianceScore?: number;

  // @ApiProperty({ example: 'Excellent', required: false })
  // @IsOptional()
  // @IsString()
  // performanceRating?: string;
}

// Update staff profile image DTO
export class ProfileImageDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  profileImage: Express.Multer.File;
}

// Staff Response DTO (matches frontend exactly)
export class RoleDto {
  @ApiProperty({ example: 'role-uuid-001' })
  id: string;

  @ApiProperty({ example: 'Super Administrator' })
  name: string;

  @ApiProperty({
    example: 'Full system access with all permissions',
    required: false,
  })
  description?: string;

  @ApiProperty({ example: 'System', enum: ['System', 'Custom'] })
  type: string;

  @ApiProperty({ example: 'Active', enum: ['Active', 'Pending', 'Inactive'] })
  status: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: '2024-12-19T08:30:00Z' })
  updatedAt: string;
}

export class StaffResponseDto {
  // Basic Info
  @ApiProperty({ example: 'staff-001' })
  id: string;

  @ApiProperty({ example: 'Kwame' })
  firstName: string;

  @ApiProperty({ example: 'Sahabia' })
  lastName: string;

  @ApiProperty({ example: 'Abena', required: false })
  middleName?: string;

  @ApiProperty({ example: 'kwame.sahabia@sghs.com' })
  email: string;

  @ApiProperty({ example: '+233 24 123 4567', required: false })
  phone?: string;

  @ApiProperty({ example: '123 Independence Avenue, Accra', required: false })
  address?: string;

  // Role & Status
  @ApiProperty({ example: 'uuid-role-id' })
  roleId: string;

  @ApiProperty({
    type: RoleDto,
    required: false,
    description: 'Role information with permissions',
  })
  role?: RoleDto;

  @ApiProperty({ example: 'active' })
  status: string;

  // Emergency Contact
  @ApiProperty({
    required: false,
    example: {
      name: 'Akosua Asante',
      relationship: 'Spouse',
      phone: '+233 24 987 6543',
    },
  })
  emergencyContact?: {
    name: string;
    relationship?: string;
    phone?: string;
  };

  // Employment Details
  @ApiProperty({
    example: {
      employeeId: 'EMP-001',
      hireDate: '2024-01-15T10:00:00Z',
      salary: 15_000,
      contractType: 'Full-time',
      workLocation: 'Head Office, Accra',
    },
  })
  employmentDetails: {
    employeeId?: string;
    hireDate?: string;
    salary?: number;
    contractType?: string;
    workLocation?: string;
  };

  // Profile
  @ApiProperty({ example: '/avatars/kwame.jpg', required: false })
  profileImage?: string;

  @ApiProperty({
    example: 'Experienced operations administrator with 8+ years...',
    required: false,
  })
  bio?: string;

  // Security Info
  @ApiProperty({
    example: {
      twoFactorEnabled: true,
      lastPasswordChange: '2024-10-15T14:30:00Z',
      passwordExpiry: '2025-01-15T14:30:00Z',
      failedLoginAttempts: 1,
      accountLocked: false,
      securityQuestions: 3,
    },
  })
  securityInfo: {
    twoFactorEnabled: boolean;
    lastPasswordChange?: string;
    passwordExpiry?: string;
    failedLoginAttempts: number;
    accountLocked: boolean;
  };

  // Performance Metrics
  @ApiProperty({
    example: {
      totalLogins: 156,
      averageSessionDuration: '4h 23m',
      tasksCompleted: 89,
      complianceScore: 98,
      lastPerformanceReview: '2024-11-15T10:00:00Z',
      rating: 'Excellent',
    },
  })
  performanceMetrics: {
    totalLogins: number;
    averageSessionDuration?: string;
    tasksCompleted: number;
    complianceScore: number;
    lastPerformanceReview?: string;
    rating?: string;
  };

  // Tracking
  @ApiProperty({ example: '2024-12-19T08:30:00Z', required: false })
  lastLogin?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: '2024-12-19T08:30:00Z' })
  updatedAt: string;

  @ApiProperty({ example: 'system' })
  createdBy: string;
}

export class StaffDocumentDto {
  @ApiProperty({ example: 'doc-001' })
  id: string;

  @ApiProperty({ example: 'staff-001' })
  staffId: string;

  @ApiProperty({ example: 'Employment Contract' })
  name: string;

  @ApiProperty({ example: 'contract' })
  type: string;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  uploadDate: string;

  @ApiProperty({ example: '2026-01-15T10:00:00Z', required: false })
  expiryDate?: string;

  @ApiProperty({ example: '2.3 MB' })
  fileSize: string;

  @ApiProperty({ example: 'PDF' })
  fileType: string;

  @ApiProperty({
    example: 'https://storage.example.com/documents/abc123.pdf',
    required: false,
  })
  fileUrl?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: '2024-01-16T10:00:00Z' })
  updatedAt: string;
}

export class UploadStaffDocumentDto {
  @ApiProperty({ required: false, example: 'Employment Contract' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ enum: DocumentType, example: DocumentType.PASSPORT })
  @IsEnum(DocumentType, { message: 'Invalid document type' })
  type: DocumentType;

  @ApiProperty({ enum: DocumentStatus, example: DocumentStatus.PENDING })
  @IsEnum(DocumentStatus, { message: 'Invalid document status' })
  status: DocumentStatus;

  @ApiProperty({ required: false, example: '2026-01-15T10:00:00Z' })
  @IsOptional()
  @IsString()
  expiryDate?: string;
}

export class ApiKeyPairDto {
  @ApiProperty({ example: 'clx123abc...' })
  id: string;

  @ApiProperty({ example: 'pk_test_abc123xyz789...' })
  publicKey: string;

  @ApiProperty({ example: 'sk_test_xyz789abc123...' })
  secretKey: string;

  @ApiProperty({
    example:
      'Store your secret key securely. You will not be able to see it again.',
  })
  message: string;
}

export class StaffCreationResponseDto {
  @ApiProperty({ type: StaffResponseDto })
  staff: StaffResponseDto;

  @ApiProperty({ type: ApiKeyPairDto })
  apiKeys: ApiKeyPairDto;
}

// Minimal Permission DTO for list views
export class MinimalPermissionDto {
  @ApiProperty({ example: 'permission-uuid-001' })
  id: string;

  @ApiProperty({ example: 'Create Staff' })
  name: string;

  @ApiProperty({ example: 'staff.create' })
  value: string;

  @ApiProperty({ example: 'staff' })
  resource: string;

  @ApiProperty({ example: 'create' })
  action: string;
}

// Minimal Role DTO for list views
export class MinimalRoleDto {
  @ApiProperty({ example: 'role-uuid-001' })
  id: string;

  @ApiProperty({ example: 'Super Administrator' })
  name: string;

  @ApiProperty({ example: 'System', enum: ['System', 'Custom'] })
  type: string;

  @ApiProperty({ example: 'Active', enum: ['Active', 'Pending', 'Inactive'] })
  status: string;

  @ApiProperty({ type: [MinimalPermissionDto] })
  permissions: MinimalPermissionDto[];
}

// Minimal Staff DTO for list views
export class StaffListItemDto {
  @ApiProperty({ example: 'staff-uuid-001' })
  id: string;

  @ApiProperty({ example: 'Kwame' })
  firstName: string;

  @ApiProperty({ example: 'Sahabia' })
  lastName: string;

  @ApiProperty({ example: 'kwame.sahabia@sghs.com' })
  email: string;

  @ApiProperty({ example: '+233 24 123 4567', required: false })
  phone?: string;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ type: MinimalRoleDto, required: false })
  role?: MinimalRoleDto;

  @ApiProperty({ example: '/avatars/kwame.jpg', required: false })
  profileImage?: string;

  @ApiProperty({ example: '2024-12-19T08:30:00Z', required: false })
  lastLogin?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: string;
}

// Change Password DTO
export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @ApiProperty()
  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters long' })
  @IsNotEmpty()
  newPassword: string;
}
