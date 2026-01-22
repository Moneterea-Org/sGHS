import api from "@/lib/axios";
import {
  VerifyTokenResponse,
  LoginCredentials,
  LoginResponse,
  AuthStaff,
  SetupResponse,
  mfaRequiredResponse,
  ValidatedStaff,
} from "@/types/auth";
import { newStaffData, Staff } from "@/types/staff";

export const authService = {
  // Create staff
  create: async (submitData: newStaffData): Promise<Staff> => {
    const { data } = await api.post("/auth/create", submitData);
    return data;
  },

  // Initiate staff signup
  initiate: async (submitData: {
    email: string;
    roleId: string;
  }): Promise<{ message: string }> => {
    const { data } = await api.post("/auth/initiate", submitData);
    return data;
  },

  verifyToken: async (token: string): Promise<VerifyTokenResponse> => {
    const response = await api.post("/auth/verify-token", { token });
    return response.data;
  },

  /**
   * Login with email and password
   * Tokens are stored in httpOnly cookies by the server
   */
  login: async (
    credentials: LoginCredentials,
  ): Promise<LoginResponse | mfaRequiredResponse> => {
    const { data } = await api.post<LoginResponse | mfaRequiredResponse>(
      "/auth/login",
      credentials,
    );
    return data;
  },

  /**
   * Get current authenticated user
   */
  me: async (): Promise<AuthStaff> => {
    const { data } = await api.get<AuthStaff>("/auth/me");
    console.log("🔍 /auth/me API response:", {
      data,
      hasRole: !!data.role,
      hasRoleType: !!data.roleType,
      role: data.role,
      roleType: data.roleType,
      allKeys: Object.keys(data),
    });
    return data;
  },

  /**
   * Validate current session and return minimal staff data
   */
  validate: async (): Promise<ValidatedStaff> => {
    const { data } = await api.get<ValidatedStaff>("/auth/validate");
    return data;
  },

  /**
   * Logout (clears cookies on server)
   */
  logout: async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } finally {
      // Always redirect to login, even if API call fails
      // basePath is "/admin" so we need to include it
      window.location.href = "/auth/login";
    }
  },

  /**
   * Check if user is authenticated (client-side)
   * Since tokens are in httpOnly cookies, we check by calling /me
   */
  isAuthenticated: async (): Promise<boolean> => {
    try {
      await authService.validate();
      return true;
    } catch {
      return false;
    }
  },

  // ============================================================
  // MFA Related API Calls
  // ============================================================
  // 1. Function for checking status
  getMFAStatus: async (): Promise<boolean> => {
    const response = await api.get<{ enabled: boolean }>("/auth/mfa/status");

    // Check for success (e.g., status 200) and return the boolean flag
    if (response.status !== 200) {
      throw new Error("Failed to retrieve MFA status");
    }
    return response.data.enabled;
  },

  setupMFA: async (): Promise<SetupResponse> => {
    const response = await api.post<SetupResponse>("/auth/mfa/setup");
    if (response.status < 200 || response.status >= 300)
      throw new Error("Failed to initiate MFA setup");
    return response.data;
  },

  confirmAndEnableMfa: async (token: string): Promise<boolean> => {
    const response = await api.post<boolean>("/auth/mfa/confirm", { token });
    return response.data;
  },

  useDisableMFA: async (token: string): Promise<boolean> => {
    const response = await api.post<boolean>("/auth/mfa/disable", { token });
    return response.data;
  },

  // Verify MFA code during login
  verifyMfaLogin: async (
    tempToken: string,
    mfaCode: string
  ): Promise<{ fullToken: string }> => {
    const response = await api.post<{ fullToken: string }>("/auth/verify-mfa", {
      tempToken,
      mfaCode
    });
    return response.data;
  },
};
