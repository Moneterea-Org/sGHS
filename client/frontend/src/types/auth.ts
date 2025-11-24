export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
  };
}

export interface VerifyTokenResponse {
  email: string;
  purpose: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  iat?: number;
  exp?: number;
  createdBy?: string | null;
  createdAt?: string;
}

export interface mfaRequiredResponse {
  status: string;
  tempToken: string;
  email: string;
}

export interface AuthStaff {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  role: string;
  department: string;
  profileImage: string | null;
  permissions: string[];
}

// ============================================================
// MFA Related Types
// ============================================================

export interface SetupResponse {
  secret: string;
  qrCode: string; // URL for QR code
  backupCodes: string[]; // Plain backup codes
}