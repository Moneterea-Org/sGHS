export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  staff: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export interface mfaRequiredResponse {
  status: string;
  tempToken: string;
  email: string;
}

export interface ValidatedStaff {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  roleType: string;
}

export interface VerifyTokenResponse {
  message?: string;
  email: string;
  roleName: string;
  roleId: string;
  token: string;
}

export interface AuthStaff {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  role: string;
  roleType: string;
  department?: string;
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
