// lib/hooks/use-auth.ts
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { toast } from "sonner";
import { authApi, type LoginRequest, type LoginResponse } from "@/lib/api/auth";
import { useAuthStore } from "@/stores/auth-stores";
import { ErrorHandler } from "@/lib/errors/handler";

export function useAuth() {
  const router = useRouter();
  const {
    user,
    isLoading,
    error,
    mfaTempToken,
    setUser,
    setLoading,
    setError,
    setMfaTempToken,
    clearAuth,
  } = useAuthStore();

  /**
   * Initialize auth state on mount
   */
  useEffect(() => {
    // Helper to check if current page is an auth page
    const isAuthPage = () => {
      if (typeof window === "undefined") return false;
      const pathname = window.location.pathname;
      return (
        pathname.startsWith("/auth/") ||
        pathname.startsWith("/mfa/")
      );
    };

    const initAuth = async () => {
      try {
        setLoading(true);
        const currentUser = await authApi.validateSession();
        setUser(currentUser);
      } catch (error) {
        // If session check fails, clear auth
        clearAuth();
      } finally {
        setLoading(false);
      }
    };

    // Only init if we don't have a user AND we are not on an auth page
    if (!user && !isAuthPage()) {
      initAuth();
    }
  }, [user, clearAuth, setLoading, setUser]);

  /**
   * Login function
   */
  const login = useCallback(
    async (credentials: LoginRequest) => {
      try {
        setLoading(true);
        setError(null);

        const response = await authApi.login(credentials);

        // Check if MFA is required
        if ("requiresMfa" in response && response.requiresMfa) {
          setMfaTempToken(response.tempToken);
          toast.info("MFA Required", {
            description: "Please enter your MFA code to continue.",
          });
          return { requiresMfa: true as const };
        }

        // Regular login success - TypeScript now knows this is LoginResponse
        if ("user" in response && response.user) {
          const loginResponse = response as LoginResponse;
          setUser(loginResponse.user);
          toast.success("Login Successful", {
            description: `Welcome back, ${loginResponse.user.fullName || loginResponse.user.email}!`,
          });

          return { requiresMfa: false as const, user: loginResponse.user };
        }

        // Fallback (should never reach here)
        throw new Error("Unexpected login response format");
      } catch (error: unknown) {
        // Use ErrorHandler for consistent error handling
        const apiError = ErrorHandler.parseApiError(error);
        const userMessage = ErrorHandler.getUserMessage(apiError);
        
        setError(userMessage);
        ErrorHandler.logError(apiError, { action: "login" });
        
        // Don't show toast - error will be displayed in Alert component
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setMfaTempToken, setUser]
  );

  /**
   * Verify MFA code
   */
  const verifyMfa = useCallback(
    async (mfaCode: string) => {
      if (!mfaTempToken) {
        throw new Error("No MFA temp token available");
      }

      try {
        setLoading(true);
        setError(null);

        await authApi.verifyMfa({
          tempToken: mfaTempToken,
          mfaCode,
        });

        // Get updated user info
        const currentUser = await authApi.validateSession();
        setUser(currentUser);
        setMfaTempToken(null);

        toast.success("MFA Verified", {
          description: "Login successful!",
        });

        return currentUser;
      } catch (error: unknown) {
        // Use ErrorHandler for consistent error handling
        const apiError = ErrorHandler.parseApiError(error);
        const userMessage = ErrorHandler.getUserMessage(apiError);
        
        setError(userMessage);
        ErrorHandler.logError(apiError, { action: "verifyMfa" });
        
        toast.error("MFA Verification Failed", {
          description: userMessage,
        });
        
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [mfaTempToken, setLoading, setError, setUser, setMfaTempToken]
  );

  /**
   * Logout function
   */
  const logout = useCallback(async () => {
    try {
      setLoading(true);
      await authApi.logout();
      clearAuth();
      toast.success("Logged Out", {
        description: "You have been successfully logged out.",
      });
      router.push("/auth/login");
    } catch (error: unknown) {
      // Use ErrorHandler for consistent error handling
      ErrorHandler.showError(error, "Logout Failed");
    } finally {
      setLoading(false);
    }
  }, [clearAuth, router, setLoading]);

  /**
   * Refresh user data
   */
  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await authApi.validateSession();
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      clearAuth();
      throw error;
    }
  }, [setUser, clearAuth]);

  return {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    requiresMfa: !!mfaTempToken,
    login,
    verifyMfa,
    logout,
    refreshUser,
  };
}
