import { SignupSubmitData } from "@/app/(main)/auth/_components/register/signup-schema";
import api from "@/lib/axios";
import {
  LoginCredentials,
  LoginResponse,
  mfaRequiredResponse,
  SetupResponse,
  VerifyTokenResponse,
} from "@/types/auth";
import { ICreateUsersDto, UsersResponseDto } from "@/types/users";

export const authService = {
  // signup
  signup: async (
    submitData: SignupSubmitData,
  ): Promise<{ message: string }> => {
    console.log("Submitting signup data:", submitData);
    const { data } = await api.post("/auth/signup", submitData);
    return data;
  },

  verifyToken: async (token: string): Promise<VerifyTokenResponse> => {
    const response = await api.post<VerifyTokenResponse>("/auth/verify-token", {
      token,
    });
    return response.data;
  },

  verifyAccount: async (
    token: string,
  ): Promise<{
    message: string;
    userId: string;
    email: string;
    accountType: string;
  }> => {
    const response = await api.post("/auth/verify-account", { token });
    return response.data;
  },

  completeSignup: async (
    submitData: ICreateUsersDto,
  ): Promise<UsersResponseDto> => {
    console.log("Submitting complete signup data:", submitData);
    const { data } = await api.post("/auth/complete-signup", submitData);
    return data;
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
  me: async (): Promise<UsersResponseDto> => {
    const { data } = await api.get<UsersResponseDto>("/auth/me");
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
    mfaCode: string,
  ): Promise<{ fullToken: string }> => {
    const response = await api.post<{ fullToken: string }>("/auth/verify-mfa", {
      tempToken,
      mfaCode,
    });
    return response.data;
  },
};
