"use client";

import { useEffect } from "react";

import { useRouter } from "next/navigation";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { authService } from "@/services/auth.service";
import { LoginCredentials } from "@/types/auth";
import { UsersResponseDto } from "@/types/users";

// Error response type
interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

// ============================================================================
// STAFF INVITATION & CREATION
// ============================================================================

/**
 * Initiate user (send invitation email)
 */
export function useSignup(token?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.signup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success("Account verification link sent. Please check your email.");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to send invitation";
      toast.error(message);
    },
  });
}

/**
 * Verify user invitation token (get user info without activating)
 */
export function useVerifySignupToken(token: string) {
  return useQuery({
    queryKey: ["verify-token", token],
    queryFn: async () => {
      try {
        return await authService.verifyToken(token);
      } catch (error) {
        if (error instanceof AxiosError && error.response?.data?.message) {
          throw new Error(error.response.data.message);
        }
        throw error;
      }
    },
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  });
}

/**
 * Verify and activate user account
 */
export function useVerifyAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => authService.verifyAccount(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success("Account verified successfully!");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to verify account";
      toast.error(message);
    },
  });
}

/**
 * Create user (complete signup)
 */
export function useCompleteSignup() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: authService.completeSignup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success("Account created successfully! Please log in.");
      router.push("/auth/login");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to create user";
      toast.error(message);
    },
  });
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

/**
 * Login mutation
 * Server sets httpOnly cookie (_sghs_userId) for session-based auth
 */
export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => {
      console.log("[Login] Attempting login with email:", credentials.email);
      return authService.login(credentials);
    },
    onSuccess: (data) => {
      console.log("[Login] Login successful, response:", data);

      // Check if this is a successful login (has user) or MFA required
      if (data && "user" in data) {
        const userData = data.user;
        console.log("[Login] User data received:", userData);

        // Cache user data immediately
        queryClient.setQueryData(["currentUser"], userData);

        // Show success message
        toast.success(`Welcome back, ${userData.fullName || userData.email}!`);

        // Get redirect URL from query params or default to platform dashboard
        const redirectUrl =
          new URLSearchParams(window.location.search).get("redirect") ||
          "/platform/dashboard";

        // Small delay to ensure cookie is set before redirect and toast is visible
        setTimeout(() => {
          router.push(redirectUrl);
        }, 100);
      } else if (data && "status" in data && data.status === "MFA_REQUIRED") {
        // Handle MFA required case
        console.log("[Login] MFA required:", data);
        // TODO: Handle MFA flow
        toast.info("MFA verification required");
      } else {
        console.warn("[Login] Unexpected response format:", data);
        toast.error("Login successful but unexpected response format");
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Invalid credentials";
      const status = error.response?.status;
      console.error("[Login] Login failed:", {
        status,
        message,
        error: error.response?.data,
      });
      toast.error(message);
    },
  });
}

/**
 * Get current authenticated user
 * This is the primary source of truth for auth state
 * Optimized with initialData support for SSR
 */
export function useStaff(initialData?: UsersResponseDto | null) {
  return useQuery<UsersResponseDto>({
    queryKey: ["currentUser"],
    queryFn: authService.me,
    initialData: initialData ?? undefined,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache longer
    retry: false, // Don't retry on 401 - let interceptor handle it
    refetchOnWindowFocus: false, // Prevent refetch on tab switch
  });
}

/**
 * Logout mutation
 * Clears server-side cookies and client-side cache
 */
export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      // Always clear cache and redirect, even if API call fails
      queryClient.clear();

      // Note: authService.logout already handles redirect
      // But we'll keep this as a safety net
      if (!window.location.pathname.includes("/auth/login")) {
        router.push("/auth/login");
      }
    },
  });
}

/**
 * Main auth hook - provides authentication state and actions
 * Use this in your components that need auth info
 */
export function useAuth() {
  const { data: user, isLoading, error } = useStaff();

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
    isError: !!error,
  };
}

/**
 * Hook to proactively refresh session before it expires
 * Call this in your main layout to keep sessions alive
 *
 * Note: The backend SessionStrategy automatically extends sessions on any
 * authenticated request. We call /auth/me periodically to keep the session alive,
 * but we don't need to do this too frequently to avoid database load.
 */
export function useSessionRefresh() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    // Only refresh if user is authenticated
    if (!isAuthenticated) return;

    // Refresh interval: 13 minutes (780000ms)
    // Backend session duration is 15 minutes, so refreshing at 13 minutes
    // gives us a 2-minute buffer before expiration
    // This reduces database load while still keeping sessions alive
    const REFRESH_INTERVAL = 13 * 60 * 1000; // 13 minutes

    let consecutiveFailures = 0;
    const MAX_CONSECUTIVE_FAILURES = 3;

    const refreshSession = async () => {
      try {
        // Call /auth/me to refresh/extend the session
        // The backend SessionStrategy will:
        // 1. Validate the session
        // 2. Extend expiresAt and update lastActivityAt
        // 3. Return user data
        await authService.me();
        console.log(
          "[SessionRefresh] Session refreshed successfully via /auth/me",
        );
        consecutiveFailures = 0; // Reset failure count on success
      } catch (error: any) {
        const status = error?.response?.status;

        // Handle 500 errors - these are backend database issues
        if (status === 500) {
          consecutiveFailures++;
          console.warn(
            `[SessionRefresh] Backend error (500) during session refresh. Consecutive failures: ${consecutiveFailures}/${MAX_CONSECUTIVE_FAILURES}`,
            error.response?.data,
          );

          // If we have too many consecutive 500s, stop trying
          // This prevents overwhelming the backend when it's having issues
          if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
            console.error(
              "[SessionRefresh] Too many consecutive 500 errors. Stopping proactive refresh to avoid backend load.",
            );
            // Don't clear the interval - just stop making requests
            // The session will expire naturally, and user can re-login
            return;
          }

          // For transient 500s, just wait for next interval
          return;
        }

        // For 401s, session is dead - let the axios interceptor handle it
        if (status === 401) {
          console.error(
            "[SessionRefresh] Session expired (401). Interceptor will handle redirect.",
          );
          consecutiveFailures = 0; // Reset - this is expected behavior
          return;
        }

        // For other errors, log and track failures
        console.error("[SessionRefresh] Failed to refresh session:", error);
        consecutiveFailures++;

        // If we have too many failures, stop trying
        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          console.error(
            "[SessionRefresh] Max consecutive failures reached. Stopping proactive refresh.",
          );
        }
      }
    };

    // Don't refresh immediately on mount - wait for the first interval
    // This prevents multiple simultaneous calls when the component mounts
    // The session is already valid from the initial auth check

    // Set up interval to refresh periodically
    const interval = setInterval(refreshSession, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [isAuthenticated]);
}

// ============================================================================
// PROTECTED ROUTE HOOK
// ============================================================================

/**
 * Hook to protect routes - redirects to login if not authenticated
 * Use this in pages that require authentication
 *
 * @example
 * ```tsx
 * export default function DashboardPage() {
 *   useRequireAuth();
 *
 *   return <div>Protected content</div>;
 * }
 * ```
 */
export function useRequireAuth() {
  const router = useRouter();
  const { user, isLoading, isError } = useAuth();

  useEffect(() => {
    // Don't redirect while loading
    if (isLoading) return;

    // Redirect if not authenticated
    if (isError || !user) {
      toast.error("Please log in to continue");
      router.push("/auth/login");
    }
  }, [user, isLoading, isError, router]);

  return { user, isLoading };
}

// ============================================================================
// MFA HOOKS
// ============================================================================
export interface useIsMFAEnabledResult {
  isMFAEnabled: boolean;
  isLoading: boolean;
  isError: boolean;
}

/**
 * Hook to check if MFA is enabled for the current user
 */
export function useIsMFAEnabled(): useIsMFAEnabledResult {
  const { isLoading: isAuthLoading } = useAuth(); // Example line to show where isAuthLoading might come from

  const {
    data: isMFAEnabled,
    isLoading: isQueryLoading,
    isError,
  } = useQuery<boolean>({
    queryKey: ["mfa", "status"], // Correct key

    queryFn: async () => {
      const response = await authService.getMFAStatus();
      return response;
    },

    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  return {
    isMFAEnabled: isMFAEnabled ?? false,
    isLoading: isAuthLoading || isQueryLoading,
    isError,
  };
}

export function useSetupMFA() {
  // Query client for invalidation
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.setupMFA,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mfa", "setup"] });
      toast.success("MFA setup initiated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to initiate MFA setup";
      toast.error(message);
    },
  });
}

export function useConfirmAndEnableMFA() {
  // Query client for invalidation
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => authService.confirmAndEnableMfa(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mfa", "status"] });
      toast.success("MFA enabled successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to enable MFA";
      toast.error(message);
    },
  });
}

export function useDisableMFA() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => authService.useDisableMFA(token),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mfa", "status"] });
      toast.success("MFA disabled successfully");
    },

    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to disable MFA";

      // Log detailed info only in development or send to monitoring service
      if (process.env.NODE_ENV === "development") {
        console.error("Disable MFA error:", error);
      } else {
        // Send to external logging (e.g. Sentry)
        // Sentry.captureException(error);
      }
    },
  });
}

// Use verify mfa login hook
export function useVerifyMfa() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tempToken,
      mfaCode,
    }: {
      tempToken: string;
      mfaCode: string;
    }) => authService.verifyMfaLogin(tempToken, mfaCode),
    onSuccess: (data) => {
      // Cache user data immediately
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });

      toast.success("MFA verification successful");
      router.push("/platform");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "MFA verification failed";
      toast.error(message);
    },
  });
}
