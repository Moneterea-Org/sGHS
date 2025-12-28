import api from "@/lib/axios";
import {
  VerifyTokenResponse,
  LoginCredentials,
  LoginResponse,
  AuthStaff,
  SetupResponse,
  mfaRequiredResponse,
} from "@/types/auth";
import { newStaffData, Staff } from "@/types/staff";

export const authService = {
  // Create staff
  create: async (submitData: newStaffData): Promise<Staff> => {
    const { data } = await api.post("/auth/create-staff", submitData);
    return data;
  },

  // Initiate staff signup
  initiate: async (submitData: {
    email: string;
    roleId: string;
  }): Promise<{ message: string }> => {
    const { data } = await api.post("/auth/initiate-staff", submitData);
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
    return data;
  },

  /**
   * Logout (clears cookies on server)
   * Since cookies are httpOnly, we can't delete them from JavaScript.
   * The server must clear them via Set-Cookie header.
   */
  logout: async (): Promise<void> => {
    try {
      // Call logout endpoint - server will send Set-Cookie header to clear the cookie
      await api.post("/auth/logout");
      
      // Wait a bit to ensure browser processes the Set-Cookie header
      // This is important for cross-domain cookies with sameSite: 'none'
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      // Even if API call fails, proceed with redirect
      // The server should have attempted to clear the cookie
      console.error("Logout API call failed:", error);
    } finally {
      // Force full page reload to ensure browser processes the cleared cookie
      // Using window.location.href forces a complete page reload, which will
      // respect the server's Set-Cookie header that cleared the cookie
      window.location.href = "/auth/login";
    }
  },

  /**
   * Check if user is authenticated (client-side)
   * Since tokens are in httpOnly cookies, we check by calling /me
   */
  isAuthenticated: async (): Promise<boolean> => {
    try {
      await authService.me();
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