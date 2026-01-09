import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
} from 'class-validator';

// Enums matching frontend exactly
export enum StaffRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  MANAGER = 'manager',
  OPERATOR = 'operator',
  ANALYST = 'analyst',
}

export enum StaffDepartment {
  OPERATIONS = 'operations',
  COMPLIANCE = 'compliance',
  FINANCE = 'finance',
  TECHNOLOGY = 'technology',
  CUSTOMER_SUPPORT = 'customer_support',
}

export enum StaffStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_APPROVAL = 'pending_approval',
}

export enum StaffPermission {
  ALL_PERMISSIONS = 'all_permissions',
  USER_MANAGEMENT = 'user_management',
  TRANSACTION_MONITORING = 'transaction_monitoring',
  COMPLIANCE_REVIEW = 'compliance_review',
  FINANCIAL_OPERATIONS = 'financial_operations',
  SYSTEM_CONFIGURATION = 'system_configuration',
  AUDIT_LOGS = 'audit_logs',
  CUSTOMER_SUPPORT = 'customer_support',
}

export class InitiateStaffDto {
  @IsEmail()
  email: string;

  @IsString()
  role: StaffRole;

  @IsString()
  department: StaffDepartment;

  @IsString({ each: true })
  permissions: StaffPermission[];
}

export class CompleteSignupDto {
  @IsString()
  token: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  middleName: string;

  @IsString()
  @MinLength(3)
  @MaxLength(30)
  username: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class ResendSignupDto {
  @IsEmail()
  email: string;
}

export interface SessionMetadata {
  loginMethod: string;
  deviceType: string;
}

export interface MfaSessionData {
  staffId: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
}

export interface LoginSuccessResponse {
  status: 'SUCCESS';
  message: string;
  _sghs_staffId: string;
  staff: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    role: StaffRole;
    permissions: StaffPermission[];
    profileImage: unknown;
  };
}

export interface MfaRequiredResponse {
  status: 'MFA_REQUIRED';
  message: string;
  tempToken: string;
}

export interface MfaSetupRequiredResponse {
  status: 'MFA_SETUP_REQUIRED';
  message: string;
}

export type LoginResponse =
  | LoginSuccessResponse
  | MfaRequiredResponse
  | MfaSetupRequiredResponse;
