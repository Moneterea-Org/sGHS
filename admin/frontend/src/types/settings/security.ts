export interface SecuritySettings {
  // JWT Configuration
  jwt: {
    secret: string; // Masked in UI
    accessExpiry: string; // e.g., "15m", "30m"
    refreshExpiry: string; // e.g., "7d", "1d"
  };

  // Password Policies
  password: {
    maxFailedAttempts: number;
    lockoutDuration: number; // in minutes
    minLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumbers: boolean;
    requireSpecialChars: boolean;
    expiryDays: number | null; // null = no expiry
  };

  // MFA Configuration
  mfa: {
    encryptionKey: string; // Masked in UI
    backupCodePepper: string; // Masked in UI
    requiredForSuperAdmin: boolean;
    requiredForStaff: boolean;
    requireHardwareKey: boolean;
  };

  // API Key Encryption
  apiKey: {
    encryptionKey: string; // Masked in UI
  };

  // IP Validation
  ipValidation: {
    enabled: boolean;
  };

  // Account Lockout
  accountLockout: {
    maxFailedAttempts: number;
    lockoutDuration: number; // in minutes
    autoUnlock: boolean;
    notifySecurityTeam: boolean;
  };
}

export interface UpdateSecuritySettingsDto {
  jwt?: Partial<SecuritySettings["jwt"]>;
  password?: Partial<SecuritySettings["password"]>;
  mfa?: Partial<SecuritySettings["mfa"]>;
  apiKey?: Partial<SecuritySettings["apiKey"]>;
  ipValidation?: Partial<SecuritySettings["ipValidation"]>;
  accountLockout?: Partial<SecuritySettings["accountLockout"]>;
}

