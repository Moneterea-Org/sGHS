import {
  IsString,
  IsEmail,
  IsOptional,
  IsNotEmpty,
  MinLength,
  IsNumber,
  IsBoolean,
  IsDateString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UploadApiResponse } from 'cloudinary';

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters long' })
  @IsNotEmpty()
  newPassword: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token: string;
}

// Create users DTO
export class CreateUsersDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    required: true,
  })
  @IsString()
  @IsNotEmpty()
  token: string;

  // ─── Required Basic Info ──────────────────────────────
  @ApiProperty({ example: 'Kwame' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Sahabia' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'Abena', required: false })
  @IsOptional()
  @IsString()
  middleName?: string;

  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '1990-05-12' })
  @IsDateString()
  @IsNotEmpty()
  dateOfBirth: Date;

  // ─── Password ──────────────────────────────
  @ApiProperty({ description: 'Initial password for the user' })
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters long' })
  @IsNotEmpty()
  password: string;

  // ─── Optional Contact Info ──────────────────────────────
  @ApiProperty({ example: '+233 24 123 4567', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: '123 Independence Avenue, Accra', required: false })
  @IsOptional()
  @IsString()
  addressLine1?: string;

  @ApiProperty({ example: 'Apartment 5B', required: false })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiProperty({ example: 'Accra', required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ example: 'Greater Accra', required: false })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({ example: 'GA123', required: false })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiProperty({ example: 'Ghana', required: false })
  @IsOptional()
  @IsString()
  country?: string;

  // ─── Emergency Contact ──────────────────────────────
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

  // ─── Employment & Financial Info ──────────────────────────────
  @ApiProperty({ example: 'Employed', required: false })
  @IsOptional()
  @IsString()
  employmentStatus?: string;

  @ApiProperty({ example: 'Operations Manager', required: false })
  @IsOptional()
  @IsString()
  occupation?: string;

  @ApiProperty({ example: 'Acme Corp', required: false })
  @IsOptional()
  @IsString()
  employerName?: string;

  @ApiProperty({ example: 'Salary', required: false })
  @IsOptional()
  @IsString()
  sourceOfFunds?: string;

  @ApiProperty({ example: '5000–10000', required: false })
  @IsOptional()
  @IsString()
  incomeRange?: string;

  @ApiProperty({ example: 12000, required: false })
  @IsOptional()
  @IsNumber()
  annualIncome?: number;

  @ApiProperty({ example: 'Moderate', required: false })
  @IsOptional()
  @IsString()
  riskTolerance?: string;

  @ApiProperty({ example: 'Growth', required: false })
  @IsOptional()
  @IsString()
  investmentGoal?: string;

  // ─── Profile ──────────────────────────────
  @ApiProperty({ example: '/avatars/john.jpg', required: false })
  @IsOptional()
  @IsString()
  profileImage?: string;

  @ApiProperty({
    example: 'Experienced operations administrator...',
    required: false,
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiProperty({ example: 'Additional notes about user', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  // ─── Optional Account & Security Info ──────────────────────────────
  @ApiProperty({ example: 'STANDARD', required: false })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({ example: 'ACTIVE', required: false })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ example: 'en', required: false })
  @IsOptional()
  @IsString()
  preferredLanguage?: string;

  @ApiProperty({ example: 'GHS', required: false })
  @IsOptional()
  @IsString()
  preferredCurrency?: string;

  // Legal agreements
  @IsBoolean()
  termsAccepted: boolean;

  @IsBoolean()
  privacyPolicyAccepted: boolean;
}

// Update users profile image DTO
export class ProfileImageDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  profileImage: Express.Multer.File;
}

export class UsersResponseDto {
  // Basic Information
  @ApiProperty({ example: 'users-001' })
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

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ example: 'STANDARD' })
  type: string;

  @ApiProperty({ example: 'BUSINESS', required: false })
  businessProfile?: {
    id: string;
    businessName: string;
    businessType: string;
    registrationNumber: string;
  };

  @ApiProperty({ example: '1990-05-12', required: false })
  dateOfBirth?: string;

  @ApiProperty({ example: 'en', required: false })
  preferredLanguage?: string;

  @ApiProperty({ example: 'Ghana', required: false })
  country?: string;

  @ApiProperty({ example: '123 Independence Avenue', required: false })
  addressLine1?: string;

  @ApiProperty({ example: 'Suite 100', required: false })
  addressLine2?: string;

  @ApiProperty({ example: 'Accra', required: false })
  city?: string;

  @ApiProperty({ example: 'Greater Accra', required: false })
  state?: string;

  @ApiProperty({ example: 'Male', required: false })
  gender?: string;

  @ApiProperty({ example: '12345', required: false })
  postalCode?: string;

  kycStatus?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z', required: false })
  kycVerifiedAt?: string;

  @ApiProperty({ example: 'account image', required: false })
  accountPicture?: UploadApiResponse | null;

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

  @ApiProperty({
    example: [
      {
        accountNumber: '1234567890',
        type: 'Savings',
        accountName: 'My Savings Account',
        currency: 'GHS',
        balance: 1000.5,
      },
    ],
    required: false,
  })
  fiatAccounts?:
    | Array<{
        accountNumber: string;
        type: string;
        accountName: string;
        currency: string;
      }>
    | undefined;

  // Profile Information
  @ApiProperty({
    example: { url: '/avatars/kwame.jpg' },
    required: false,
  })
  profileImage?: {
    url: string;
  };

  @ApiProperty({
    example:
      'Experienced operations administrator with 8+ years in corporate management...',
    required: false,
  })
  bio?: string;

  // Security Information
  @ApiProperty({
    example: {
      twoFactorEnabled: true,
      totpSecretIV: 'U2FsdGVkX19fZnM0VGVsbmFQZXJs==',
      totpSecretKeyVersion: 1,
      totpBackupCodes: [
        {
          hash: 'a94a8fe5ccb19ba61c4c0873d391e987982fbbd3',
          salt: '123abc',
          usedAt: null,
        },
      ],
      mfaEnforcedAt: '2024-09-10T10:00:00Z',
      lastMfaVerifiedAt: '2024-10-15T08:45:00Z',
      failedLoginCount: 1,
      lastFailedLoginAt: '2024-10-14T07:30:00Z',
      accountLocked: false,
      accountLockedAt: null,
      lastPasswordResetRequest: '2024-09-01T12:00:00Z',
    },
  })
  securityInfo: {
    twoFactorEnabled: boolean;
    totpSecretIV: string;
    totpSecretKeyVersion: number;
    totpBackupCodes: Array<{ hash: string; salt: string; usedAt: Date | null }>;
    mfaEnforcedAt: Date | null;
    lastMfaVerifiedAt: Date | null;
    failedLoginCount: number;
    lastFailedLoginAt: Date | null;
    accountLocked: boolean | null;
    accountLockedAt: Date | null;
    lastPasswordResetRequest: Date | null;
  };

  // Performance Metrics
  @ApiProperty({
    example: {
      totalLogins: 156,
      averageSessionDuration: '4h 23m',
      lifetimeValue: 42000,
      engagementScore: 88,
      referralCode: 'SGHS-KWAME-01',
      referredBy: 'SGHS-AKOSUA-12',
      referralRewardedAt: '2024-08-05T09:00:00Z',
    },
  })

  // Tracking & Audit
  @ApiProperty({ example: '2024-12-19T08:30:00Z', required: false })
  lastLogin?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: '2024-12-19T08:30:00Z' })
  updatedAt: string;

  @ApiProperty({ example: 'system' })
  createdBy: string;
}

// Minimal users DTO for list views
export class usersListItemDto {
  @ApiProperty({ example: 'users-uuid-001' })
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
