// lib/api/auth.ts
import { apiClient } from "./client";

export interface LoginRequest {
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

export interface MfaRequiredResponse {
  requiresMfa: true;
  tempToken: string;
}

export interface VerifyMfaRequest {
  tempToken: string;
  mfaCode: string;
}

export interface VerifyMfaResponse {
  fullToken: string;
}

export interface ValidateSessionResponse {
  id: string;
  email: string;
  fullName?: string;
  emailVerified: boolean;
  kycStatus: "NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "FAILED";
  accountType: "STANDARD" | "BUSINESS";
  mfaEnabled: boolean;
}

export interface BusinessProfile {
  id: string;
  businessName: string;
  businessType: BusinessType;
  registrationNumber: string;
}

export interface User {
  id: string;
  email: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  dateOfBirth?: string; // ISO date string
  emailVerified?: boolean;
  kycStatus?: "NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "FAILED";
  type?: "STANDARD" | "BUSINESS"; // API returns "type" field
  accountType?: "STANDARD" | "BUSINESS"; // Legacy field name for compatibility
  mfaEnabled?: boolean;
  businessProfile?: BusinessProfile;
}

export type BusinessType =
  | "SOLE_PROPRIETORSHIP"
  | "PARTNERSHIP"
  | "LIMITED_LIABILITY"
  | "PUBLIC_LIMITED_COMPANY"
  | "BRANCH_OF_FOREIGN_COMPANY"
  | "EXTERNAL_COMPANY"
  | "NGO"
  | "COOPERATIVE"
  | "TRUST"
  | "ASSOCIATION";

export interface SignupRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  dateOfBirth: string; // YYYY-MM-DD format
  accountType: "STANDARD" | "BUSINESS";
  termsAccepted: boolean;
  privacyPolicyAccepted: boolean;
  // Business fields (required when accountType is "BUSINESS")
  businessName?: string;
  registrationNumber?: string;
  businessType?: BusinessType;
  businessPhone?: string;
  businessEmail?: string;
}

export interface SignupResponse {
  message: string;
  user?: {
    id: string;
    email: string;
  };
}

export interface VerifyAccountRequest {
  token: string;
}

export interface VerifyAccountResponse {
  message: string;
  userId: string;
  email: string;
  accountType: string;
}

export interface RequestPasswordResetRequest {
  email: string;
}

export interface RequestPasswordResetResponse {
  message: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export const authApi = {
  /**
   * Signup/Register new user
   */
  async signup(data: SignupRequest): Promise<SignupResponse> {
    const response = await apiClient.post("/auth/signup", data);
    return response.data;
  },

  /**
   * Login with email and password
   */
  async login(data: LoginRequest): Promise<LoginResponse | MfaRequiredResponse> {
    const response = await apiClient.post("/auth/login", data);
    return response.data;
  },

  /**
   * Verify MFA code during login
   */
  async verifyMfa(data: VerifyMfaRequest): Promise<VerifyMfaResponse> {
    const response = await apiClient.post("/auth/verify-mfa", data);
    return response.data;
  },

  /**
   * Get current user (also refreshes session)
   */
  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get("/auth/me");
    return response.data;
  },

  /**
   * Validate session and fetch minimal user data
   */
  async validateSession(): Promise<ValidateSessionResponse> {
    const response = await apiClient.get<ValidateSessionResponse>("/auth/validate");
    const data = response.data;
    return {
      ...data,
      fullName: data.fullName ?? undefined,
    };
  },

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    await apiClient.post("/auth/logout");
  },

  /**
   * Get MFA status
   */
  async getMfaStatus(): Promise<{ enabled: boolean }> {
    const response = await apiClient.get("/auth/mfa/status");
    return response.data;
  },

  /**
   * Verify account with token
   */
  async verifyAccount(token: string): Promise<VerifyAccountResponse> {
    const response = await apiClient.post("/auth/verify-account", { token });
    return response.data;
  },

  /**
   * Request password reset email
   */
  async requestPasswordReset(data: RequestPasswordResetRequest): Promise<RequestPasswordResetResponse> {
    const response = await apiClient.post("/users/request-password-reset", data);
    return response.data;
  },

  /**
   * Reset password using token from email
   */
  async resetPassword(data: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    const response = await apiClient.post("/users/reset-password", data);
    return response.data;
  },
};
