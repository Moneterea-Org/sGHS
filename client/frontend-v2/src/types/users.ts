type CloudinaryUploadResponse = {
  secure_url?: string;
  url?: string;
  [key: string]: unknown;
};

export interface UsersResponseDto {
  // Basic Information
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  phone?: string;
  address?: string;
  status: string;
  type: string;
  businessProfile?: {
    id: string;
    businessName: string;
    businessType: string;
    registrationNumber: string;
  };
  dateOfBirth?: string;
  preferredLanguage?: string;
  country?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  gender?: string;
  postalCode?: string;
  kycStatus?: string;
  kycVerifiedAt?: string;
  accountPicture?: CloudinaryUploadResponse | null;

  // Emergency Contact
  emergencyContact?: {
    name: string;
    relationship?: string;
    phone?: string;
  };

  // Fiat Accounts
  fiatAccounts?:
    | Array<{
        accountNumber: string;
        type: string;
        accountName: string;
        currency: string;
      }>
    | undefined;

  // Profile Information
  profileImage?: {
    url: string;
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

  // Tracking & Audit
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
