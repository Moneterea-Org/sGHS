export interface SuperAdminSecurityPolicy {
  mfa: {
    mfaRequired: boolean;
    requireHardwareKey: boolean;
  };
  ipRestrictions: {
    ipWhitelistEnabled: boolean;
    allowedIPs: string[];
  };
  geographicRestrictions: {
    geoRestrictionEnabled: boolean;
    allowedCountries: string[]; // ISO country codes (e.g., 'GH', 'US', 'GB')
    blockVPNs: boolean;
    vpnCheckEnabled: boolean;
  };
  sessionManagement: {
    maxSessionDuration: number; // minutes
    idleTimeout: number; // minutes
    maxConcurrentSessions: number;
  };
  securityFeatures: {
    requireReauthForCritical: boolean;
    reauthValidityWindow: number; // minutes
    trustedProxies: string[];
  };
}

export interface StaffSecurityPolicy {
  businessHoursOnly: boolean;
  allowedHours: {
    start: number; // 0-23
    end: number; // 0-23
  };
  allowedDays: number[]; // 1-7 (Monday-Sunday)
  timezone: string; // e.g., 'Africa/Accra'
  mfaRequired: boolean;
}

export interface SessionPolicies {
  regularStaff: {
    accessTokenExpiry: string; // e.g., '15m'
    refreshTokenExpiry: string; // e.g., '7d'
    maxSessionDuration: number; // minutes
    idleTimeout: number; // minutes
    maxConcurrentSessions: number;
  };
  superAdmin: {
    accessTokenExpiry: string; // e.g., '30m'
    refreshTokenExpiry: string; // e.g., '1d'
    maxSessionDuration: number; // minutes
    idleTimeout: number; // minutes
    maxConcurrentSessions: number;
  };
}

export interface SessionSettings {
  superAdmin: SuperAdminSecurityPolicy;
  staff: StaffSecurityPolicy;
  sessionPolicies: SessionPolicies;
}

export interface UpdateSessionSettingsDto {
  superAdmin?: Partial<SuperAdminSecurityPolicy>;
  staff?: Partial<StaffSecurityPolicy>;
  sessionPolicies?: Partial<SessionPolicies>;
}

