// SECURITY POLICIES
// These policies define the security requirements for different staff roles

// Super Admin Policy Type
export interface SuperAdminSecurityPolicy {
  mfaRequired: boolean;
  requireHardwareKey: boolean;

  ipWhitelistEnabled: boolean;
  allowedIPs: string[];

  geoRestrictionEnabled: boolean;
  allowedCountries: string[];
  blockVPNs: boolean;

  maxSessionDuration: number;
  idleTimeout: number;
  maxConcurrentSessions: number;

  requireReauthForCritical: boolean;
  reauthValidityWindow: number;

  trustedProxies?: string[];

  vpnCheckEnabled: boolean;
}

export const SUPER_ADMIN_SECURITY_POLICY: SuperAdminSecurityPolicy = {
  // MFA Requirements
  mfaRequired: false, // Set to true in production
  requireHardwareKey: false, // Set to true when you implement YubiKey

  // IP Restrictions
  ipWhitelistEnabled: false,
  allowedIPs: [
    '127.0.0.1', // Localhost for testing
    // '203.0.113.10',
    // '198.51.100.5',
  ],

  // Geographic Restrictions
  geoRestrictionEnabled: true,
  allowedCountries: ['GH', 'US', 'GB'], // Ghana, USA, UK
  blockVPNs: false, // Set to true in production

  // Session Management
  maxSessionDuration: 30 * 60 * 1000, // 30 minutes
  idleTimeout: 10 * 60 * 1000, // 10 minutes
  maxConcurrentSessions: 2, // Only one active session at a time

  // Security
  requireReauthForCritical: true,
  reauthValidityWindow: 5 * 60 * 1000, // 5 minutes

  trustedProxies: ['127.0.0.1'],

  vpnCheckEnabled: false, // Set to true in production
};

// Normal Staff Policy Type
export interface NormalStaffSecurityPolicy {
  businessHoursOnly: boolean;
  allowedHours: { start: number; end: number };
  allowedDays: number[];
  timezone: string;
  mfaRequired: boolean;
}

export const NORMAL_STAFF_SECURITY_POLICY: NormalStaffSecurityPolicy = {
  businessHoursOnly: false, // Set to true in production
  allowedHours: { start: 8, end: 18 }, // 8 AM - 6 PM
  allowedDays: [1, 2, 3, 4, 5], // Monday-Friday (0=Sunday, 6=Saturday)
  timezone: 'Africa/Accra',

  mfaRequired: false,
};
