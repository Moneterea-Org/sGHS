import { apiClient } from "./client";

export type SecurityPolicyType = "super-admin" | "normal-staff";

export interface SecurityPolicy {
  id: string;
  type: "SUPER_ADMIN" | "NORMAL_STAFF";
  mfaRequired: boolean;
  requireHardwareKey: boolean;
  ipWhitelistEnabled?: boolean;
  allowedIPs?: string[];
  geoRestrictionEnabled?: boolean;
  allowedCountries?: string[];
  blockVPNs?: boolean;
  maxSessionDuration?: number;
  idleTimeout?: number;
  maxConcurrentSessions?: number;
  requireReauthForCritical?: boolean;
  reauthValidityWindow?: number;
  trustedProxies?: string[];
  vpnCheckEnabled?: boolean;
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
  businessHoursOnly?: boolean;
  allowedHoursStart?: number | null;
  allowedHoursEnd?: number | null;
  allowedDays?: number[];
  timezone?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string | null;
  creator?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
  } | null;
}

export interface UpdateSecurityPolicyRequest {
  mfaRequired?: boolean;
  requireHardwareKey?: boolean;
  ipWhitelistEnabled?: boolean;
  allowedIPs?: string[];
  geoRestrictionEnabled?: boolean;
  allowedCountries?: string[];
  blockVPNs?: boolean;
  maxSessionDuration?: number;
  idleTimeout?: number;
  maxConcurrentSessions?: number;
  requireReauthForCritical?: boolean;
  reauthValidityWindow?: number;
  trustedProxies?: string[];
  vpnCheckEnabled?: boolean;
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
  businessHoursOnly?: boolean;
  allowedHoursStart?: number;
  allowedHoursEnd?: number;
  allowedDays?: number[];
  timezone?: string;
}

// Map frontend type (with hyphens) to backend type (with underscores)
const mapPolicyType = (type: SecurityPolicyType): string => {
  return type === "super-admin" ? "super_admin" : "normal_staff";
};

export const authPolicyApi = {
  async getByType(type: SecurityPolicyType): Promise<SecurityPolicy> {
    const backendType = mapPolicyType(type);
    const response = await apiClient.get<SecurityPolicy>(`/auth-policy/${backendType}`);
    return response.data;
  },

  async getAll(): Promise<SecurityPolicy[]> {
    const response = await apiClient.get<SecurityPolicy[]>("/auth-policy");
    return response.data;
  },

  async update(type: SecurityPolicyType, data: UpdateSecurityPolicyRequest): Promise<SecurityPolicy> {
    const backendType = mapPolicyType(type);
    const response = await apiClient.patch<SecurityPolicy>(`/auth-policy/${backendType}`, data);
    return response.data;
  },
};

