"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { toast } from "sonner";
import { authApi, normalizeStaffUser, type LoginRequest } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";
import { useAuthStore } from "@/stores/auth-store";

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

  useEffect(() => {
    const isAuthPage = () => {
      if (typeof window === "undefined") return false;
      const pathname = window.location.pathname;
      return pathname.startsWith("/auth/");
    };

    const initAuth = async () => {
      try {
        setLoading(true);
        const currentUser = await authApi.validateSession();
        setUser(currentUser);
      } catch (error) {
        clearAuth();
      } finally {
        setLoading(false);
      }
    };

    if (!user && !isAuthPage()) {
      initAuth();
    }
  }, [user, clearAuth, setLoading, setUser]);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      try {
        setLoading(true);
        setError(null);

        const response = await authApi.login(credentials);

        if ("status" in response && response.status === "MFA_REQUIRED") {
          setMfaTempToken(response.tempToken);
          toast.info("MFA Required", {
            description: response.message,
          });
          return { requiresMfa: true as const };
        }

        if ("status" in response && response.status === "MFA_SETUP_REQUIRED") {
          setError(response.message);
          toast.error("MFA Setup Required", {
            description: response.message,
          });
          return { requiresMfa: true as const };
        }

        if ("staff" in response && response.staff) {
          const normalized = normalizeStaffUser(response.staff);
          setUser(normalized);
          toast.success("Login successful", {
            description: `Welcome back, ${normalized.fullName || normalized.email}!`,
          });
          return { requiresMfa: false as const, user: normalized };
        }

        throw new Error("Unexpected login response format");
      } catch (error: unknown) {
        const apiError = ErrorHandler.parseApiError(error);
        const userMessage = ErrorHandler.getUserMessage(apiError);

        setError(userMessage);
        ErrorHandler.logError(apiError, { action: "login" });
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setMfaTempToken, setUser]
  );

  const logout = useCallback(async () => {
    try {
      setLoading(true);
      await authApi.logout();
      clearAuth();
      toast.success("Logged out", {
        description: "You have been successfully logged out.",
      });
      router.push("/auth/login");
    } catch (error: unknown) {
      ErrorHandler.showError(error, "Logout Failed");
    } finally {
      setLoading(false);
    }
  }, [clearAuth, router, setLoading]);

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
    logout,
    refreshUser,
  };
}
