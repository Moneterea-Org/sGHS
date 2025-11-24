export interface UsersResponseDto {
  // Basic Information
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  phone?: string;
  address?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  status: string;
  type: string;
  dateOfBirth?: string;
  preferredLanguage?: string;
  preferredTimezone?: string;
  businessProfile?: {
    id: string;
    businessName: string;
    businessType: string;
    registrationNumber: string;
  }

  // Emergency Contact
  emergencyContact?: {
    name: string;
    relationship?: string;
    phone?: string;
  };

  // Employment & Financial Details
  employmentDetails: {
    employmentStatus: string;
    occupation: string;
    employerName: string;
    incomeRange: string;
    sourceOfFunds: string;
    annualIncome: number;
    riskTolerance: string;
    investmentGoal: string;
    pepStatus: boolean;
    sanctionCheck: boolean;
  };

  // Profile Information
  profileImage?: {
    url: string;
    updatedAt?: string;
  };
  bio?: string;

  // Security Information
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
  performanceMetrics: {
    totalLogins: number;
    averageSessionDuration: string | null;
    lifetimeValue: number | null;
    engagementScore: number | null;
    referralCode: string | null;
    referredBy: string | null;
    referralRewardedAt: Date | null;
  };

  // Tracking & Audit
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface ICreateUsersDto {
  // TOKEN & AUTH
  token: string;
  password: string;

  // BASIC INFO─
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  phone?: string;
  dateOfBirth: Date;

  // IDENTITY & VERIFICATION ─────────────────────
  gender?: string;
  maritalStatus?: string;

  // ADDRESS─────
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string; // default: Ghana

  // EMPLOYMENT & FINANCIAL ──────────────────────
  employmentStatus?: string; // "Employed", "Self-Employed", etc.
  occupation?: string;
  employerName?: string;
  incomeRange?: string; // "Below 1k", "1k–5k", etc.
  sourceOfFunds?: string; // "Salary", "Business", etc.
  annualIncome?: number;
  riskTolerance?: string; // "Low", "Moderate", "High"
  investmentGoal?: string; // "Savings", "Growth", etc.
  pepStatus?: boolean;
  sanctionCheck?: boolean;

  // EMERGENCY CONTACT ───────────────────────────
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;

  // ACCOUNT STATUS & TYPE ───────────────────────
  type?: string; // STANDARD, PREMIUM, etc.
  status?: string; // ACTIVE, SUSPENDED, etc.
  kycStatus?: string;
  kycLevel?: number;

  // SECURITY & MFA ──────────────────────────────
  twoFactorEnabled?: boolean;
  totpSecretEncrypted?: string;
  totpSecretIV?: string;
  totpSecretKeyVersion?: number;
  totpBackupCodes?: any;
  mfaEnforcedAt?: Date;
  lastMfaVerifiedAt?: Date;
  failedLoginCount?: number;
  accountLocked?: boolean;
  accountLockedAt?: Date;

  // PREFERENCES─
  preferredLanguage?: string; // default: 'en'
  preferredCurrency?: string; // default: 'GHS'
  consentToMarketing?: boolean;

  // TERMS & PRIVACY ─────────────────────────────
  termsAcceptedAt?: Date;
  privacyPolicyAcceptedAt?: Date;

  // PROFILE─────
  profileImage?: string | Record<string, any>;
  bio?: string;
  notes?: string;

  // REFERRALS───
  referralCode?: string;
  referredBy?: string;

  // META & TRACKING ─────────────────────────────
  createdBy?: string;
  updatedBy?: string;
  lastIpAddress?: string;
  lastUserAgent?: string;
  deviceFingerprint?: string;
  lastLocationCountry?: string;
  lastLocationCity?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

// Audit log interface
export interface AuditLog {
  id: string;
  action: string;
  description: string;
  timestamp: string;
  ipAddress: string;
  userAgent?: string;
  status: "success" | "failed";
}

// Recent activity interface
export interface RecentActivity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  icon: string;
}

// API Error type
export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

// Error response type
export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}