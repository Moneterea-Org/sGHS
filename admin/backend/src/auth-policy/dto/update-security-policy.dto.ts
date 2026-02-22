import {
  IsOptional,
  IsBoolean,
  IsInt,
  IsString,
  IsArray,
  Min,
  Max,
} from 'class-validator';

export class UpdateSecurityPolicyDto {
  @IsOptional()
  @IsBoolean()
  mfaRequired?: boolean;

  @IsOptional()
  @IsBoolean()
  requireHardwareKey?: boolean;

  @IsOptional()
  @IsBoolean()
  ipWhitelistEnabled?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIPs?: string[];

  @IsOptional()
  @IsBoolean()
  geoRestrictionEnabled?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedCountries?: string[];

  @IsOptional()
  @IsBoolean()
  blockVPNs?: boolean;

  @IsOptional()
  @IsInt()
  @Min(60000)
  maxSessionDuration?: number;

  @IsOptional()
  @IsInt()
  @Min(60000)
  idleTimeout?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxConcurrentSessions?: number;

  @IsOptional()
  @IsBoolean()
  requireReauthForCritical?: boolean;

  @IsOptional()
  @IsInt()
  @Min(60000)
  reauthValidityWindow?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  trustedProxies?: string[];

  @IsOptional()
  @IsBoolean()
  vpnCheckEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  maxFailedLoginAttempts?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  accountLockDurationMinutes?: number;

  @IsOptional()
  @IsBoolean()
  autoUnlockAfterLockout?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyOnAccountLockout?: boolean;

  @IsOptional()
  @IsInt()
  @Min(6)
  @Max(32)
  minPasswordLength?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  passwordExpiryDays?: number;

  @IsOptional()
  @IsBoolean()
  requireUppercase?: boolean;

  @IsOptional()
  @IsBoolean()
  requireLowercase?: boolean;

  @IsOptional()
  @IsBoolean()
  requireNumber?: boolean;

  @IsOptional()
  @IsBoolean()
  requireSpecialChar?: boolean;

  @IsOptional()
  @IsBoolean()
  businessHoursOnly?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(23)
  allowedHoursStart?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(23)
  allowedHoursEnd?: number;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  allowedDays?: number[];

  @IsOptional()
  @IsString()
  timezone?: string;
}
