import { BusinessType } from '../../../prisma/generated';

import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsStrongPassword,
  ValidateIf,
} from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export interface UserForLogin {
  id: string;
  email: string;
  fullName?: string;
  password: string;
  status: string;
  accountLocked: boolean | null;
  accountLockedAt: Date | null;
  failedLoginCount: number | null;
  lastLogin: Date | null;
  deactivatedAt: Date | null;
  twoFactorEnabled: boolean | null;
  firstName: string;
  lastName: string;
  middleName: string | null;
  profileImage: unknown;
}

export interface MfaSessionData {
  userId: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
}

export interface SessionMetadata {
  loginMethod: string;
  deviceType: string;
}

export interface LoginSuccessResponse {
  status: 'SUCCESS';
  message: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    profileImage: unknown;
  };
}

export interface MfaRequiredResponse {
  status: 'MFA_REQUIRED';
  message: string;
  mfaToken: string;
}

export type LoginResponse = LoginSuccessResponse | MfaRequiredResponse;

// Base signup DTO
export class SignupDto {
  @IsEmail()
  email: string;

  @IsString()
  phone: string;

  @IsStrongPassword()
  password: string;

  @IsEnum(['STANDARD', 'BUSINESS'])
  accountType: 'STANDARD' | 'BUSINESS';

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsString()
  @IsOptional()
  middleName?: string;

  @IsDateString()
  dateOfBirth: string;

  @IsString()
  @IsOptional()
  gender?: string;

  // Business fields (validated conditionally)
  @ValidateIf((o: SignupDto) => o.accountType === 'BUSINESS')
  @IsString()
  businessName?: string;

  @ValidateIf((o: SignupDto) => o.accountType === 'BUSINESS')
  @IsString()
  registrationNumber?: string;

  @ValidateIf((o: SignupDto) => o.accountType === 'BUSINESS')
  @IsEnum(BusinessType)
  businessType?: BusinessType;

  @ValidateIf((o: SignupDto) => o.accountType === 'BUSINESS')
  @IsString()
  businessPhone?: string;

  @ValidateIf((o: SignupDto) => o.accountType === 'BUSINESS')
  @IsEmail()
  businessEmail?: string;

  @IsOptional()
  profileImage?: Express.Multer.File;

  @IsBoolean()
  termsAccepted: boolean;

  @IsBoolean()
  privacyPolicyAccepted: boolean;
}

export class VerifyAccountDto {
  @IsString()
  token: string;
}
