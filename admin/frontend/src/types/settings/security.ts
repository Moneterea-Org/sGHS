/**
 * Security Policy Types
 * Aligned with backend SecurityPolicy model
 */

export type SecurityPolicyType = "SUPER_ADMIN" | "NORMAL_STAFF";

export interface SecurityPolicy {
  id: string;
  type: SecurityPolicyType;

  // MFA
  mfaRequired: boolean;
  requireHardwareKey: boolean;

  // IP Restrictions
  ipWhitelistEnabled: boolean;
  allowedIPs: string[];

  // Geographic Restrictions
  geoRestrictionEnabled: boolean;
  allowedCountries: string[];
  blockVPNs: boolean;

  // Session Management
  maxSessionDuration: number; // in milliseconds
  idleTimeout: number; // in milliseconds
  maxConcurrentSessions: number;

  // Security
  requireReauthForCritical: boolean;
  reauthValidityWindow: number; // in milliseconds

  // Proxies & VPN
  trustedProxies: string[];
  vpnCheckEnabled: boolean;

  // Password Policies
  maxFailedLoginAttempts: number;
  accountLockDurationMinutes: number; // in minutes (max 1440)
  autoUnlockAfterLockout: boolean;
  notifyOnAccountLockout: boolean;
  minPasswordLength: number; // 6-32
  passwordExpiryDays: number; // 0 = no expiry
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecialChar: boolean;

  // Business Hours (Normal Staff only)
  businessHoursOnly?: boolean;
  allowedHoursStart?: number | null; // 0-23
  allowedHoursEnd?: number | null; // 0-23
  allowedDays?: number[]; // 1-7 (Monday-Sunday)
  timezone?: string | null;

  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  creator?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface SecuritySettings {
  superAdmin: SecurityPolicy;
  normalStaff: SecurityPolicy;
}

export interface UpdateSecurityPolicyDto {
  // MFA
  mfaRequired?: boolean;
  requireHardwareKey?: boolean;

  // IP Restrictions
  ipWhitelistEnabled?: boolean;
  allowedIPs?: string[];

  // Geographic Restrictions
  geoRestrictionEnabled?: boolean;
  allowedCountries?: string[];
  blockVPNs?: boolean;

  // Session Management
  maxSessionDuration?: number; // in milliseconds
  idleTimeout?: number; // in milliseconds
  maxConcurrentSessions?: number;

  // Security
  requireReauthForCritical?: boolean;
  reauthValidityWindow?: number; // in milliseconds

  // Proxies & VPN
  trustedProxies?: string[];
  vpnCheckEnabled?: boolean;

  // Password Policies
  maxFailedLoginAttempts?: number;
  accountLockDurationMinutes?: number;
  autoUnlockAfterLockout?: boolean;
  notifyOnAccountLockout?: boolean;
  minPasswordLength?: number;
  passwordExpiryDays?: number;
  requireUppercase?: boolean;
  requireLowercase?: boolean;
  requireNumber?: boolean;
  requireSpecialChar?: boolean;

  // Business Hours (Normal Staff only)
  businessHoursOnly?: boolean;
  allowedHoursStart?: number | null;
  allowedHoursEnd?: number | null;
  allowedDays?: number[];
  timezone?: string | null;
}

export interface UpdateSecuritySettingsDto {
  superAdmin?: Partial<UpdateSecurityPolicyDto>;
  normalStaff?: Partial<UpdateSecurityPolicyDto>;
}
