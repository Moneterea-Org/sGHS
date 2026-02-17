export interface ClientDetails {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  clientType: string;
  accountType: string;
  verificationStatus: string;
  kycStatus: string;
  kycLevel: string;
  kycVerifiedAt: string | null;
  kycExpiresAt: string | null;
  country: string;
  city: string;
  address: string;
  businessProfile: {
    id: string;
    businessName: string;
    businessType: string;
    registrationNumber: string;
    kycStatus: string;
  } | null;
  tokenDetails: {
    balance: string;
    balanceRaw: number;
    lifetimeMinted: number;
    lifetimeBurned: number;
    lastTransaction: string | null;
    transactionCount: number;
  };
  fiatDetails: {
    balance: string;
    balanceRaw: number;
    pendingBalance: number;
    lifetimeDeposits: number;
    lifetimeConverted: number;
    lastTransaction: string | null;
    transactionCount: number;
  };
  transactionLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
    singleMintLimit: string;
    dailyTransactionLimit: string;
    monthlyTransactionLimit: string;
    dailyWithdrawalLimit: string;
    monthlyWithdrawalLimit: string;
  } | null;
  complianceInfo: {
    amlRiskScore: number;
    riskLevel: string;
    riskRating: string;
    lastComplianceCheck: string;
    nextRiskReview: string | null;
    flaggedTransactions: number;
    isPoliticallyExposed: boolean;
    isPepRelative: boolean;
    sanctionsCheckStatus: string;
    lastSanctionsCheck: string | null;
    watchlistMatch: boolean;
  };
  securityInfo: {
    emailVerified: boolean;
    phoneVerified: boolean;
    twoFactorEnabled: boolean;
    mfaEnforcedAt: string | null;
    lastMfaVerifiedAt: string | null;
    passwordChangedAt: string | null;
    lastPasswordResetRequest: string | null;
    failedLoginCount: number;
    accountLocked: boolean;
    accountLockedAt: string | null;
    accountLockedUntil: string | null;
    lastFailedLoginAt: string | null;
  };
  activityStats: {
    totalDeposits: number;
    totalMints: number;
    totalRedemptions: number;
    totalLogins: number;
    lifetimeValue: number;
    engagementScore: number;
    profileCompleteness: number;
  };
  preferences: {
    preferredLanguage: string;
    preferredCurrency: string;
    timezone: string;
    emailNotifications: boolean;
    smsNotifications: boolean;
    pushNotifications: boolean;
    consentToMarketing: boolean;
  };
  accountStatus: string;
  blacklisted: boolean;
  blacklistedReason: string | null;
  blacklistedAt: string | null;
  referralInfo: {
    referralCode: string | null;
    referredBy: string | null;
    totalReferrals: number;
    referralRewardedAt: string | null;
  };
  createdAt: string;
  updatedAt: string;
  lastLogin: string | null;
  lastIpAddress: string | null;
  lastUserAgent: string | null;
  lastLoginPlatform: string | null;
  createdBy: string;
  updatedBy: string | null;
  deactivatedAt: string | null;
  deactivatedBy: string | null;
  deactivationReason: string | null;
}

export interface ActivateClientResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  kycStatus: string;
  activatedAt: string;
  activatedBy: string;
  message: string;
}

export interface SetCustomLimitsRequest {
  limits: {
    dailyMint: number;
    monthlyMint: number;
    dailyTransaction: number;
    monthlyTransaction: number;
  };
  reason: string;
  expiresAt: string;
}

export interface SetCustomLimitsResponse {
  success: boolean;
  message: string;
  userId: string;
  limits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
    dailyTransactionLimit: string;
    monthlyTransactionLimit: string;
  };
  customLimitsExpire: string;
  setBy: string;
  reason: string;
}

export interface TemporaryIncreaseLimitsRequest {
  multiplier: number;
  durationDays: number;
  reason: string;
}

export interface TemporaryIncreaseLimitsResponse {
  success: boolean;
  message: string;
  userId: string;
  originalLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  newLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  expiresAt: string;
  multiplier: number;
  reason: string;
  approvedBy: string;
}

export interface ReduceLimitsForRiskRequest {
  reductionPercentage: number;
  reason: string;
}

export interface ReduceLimitsForRiskResponse {
  success: boolean;
  message: string;
  userId: string;
  originalLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  newLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  reductionPercentage: number;
  reason: string;
  reducedBy: string;
  reducedAt: string;
}

export interface ResetLimitsResponse {
  success: boolean;
  message: string;
  userId: string;
  kycTier: string;
  limits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
    singleMintLimit: string;
    dailyTransactionLimit: string;
    monthlyTransactionLimit: string;
    dailyWithdrawalLimit: string;
    monthlyWithdrawalLimit: string;
  };
  customLimitsRemoved: boolean;
  resetBy: string;
  resetAt: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

