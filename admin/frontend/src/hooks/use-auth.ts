// "use client";

// import { useEffect } from "react";

// import { useRouter } from "next/navigation";

// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { AxiosError } from "axios";
// import { toast } from "sonner";

// import { authService } from "@/services/auth.service";
// import type { AuthStaff, LoginCredentials } from "@/types/auth";

// // Error response type
// interface ApiErrorResponse {
//   message: string;
//   error?: string;
//   statusCode?: number;
// }

// // ============================================================================
// // STAFF INVITATION & CREATION
// // ============================================================================

// /**
//  * Initiate staff (send invitation email)
//  */
// export function useInitiateStaff() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: authService.initiate,
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["staff"] });
//       toast.success("Invitation sent successfully");
//     },
//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message =
//         error.response?.data.message ?? "Failed to send invitation";
//       toast.error(message);
//     },
//   });
// }

// /**
//  * Verify staff invitation token
//  */
// export function useVerifyStaffToken(token: string) {
//   return useQuery({
//     queryKey: ["verify-token", token],
//     queryFn: async () => {
//       try {
//         return await authService.verifyToken(token);
//       } catch (error) {
//         if (error instanceof AxiosError && error.response?.data?.message) {
//           throw new Error(error.response.data.message);
//         }
//         throw error;
//       }
//     },
//     enabled: !!token,
//     retry: false,
//     staleTime: Infinity,
//   });
// }

// /**
//  * Create staff (complete signup)
//  */
// export function useCreateStaff() {
//   const queryClient = useQueryClient();
//   const router = useRouter();

//   return useMutation({
//     mutationFn: authService.create,
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["staff"] });
//       toast.success("Account created successfully! Please log in.");
//       router.push("/auth/login");
//     },
//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message = error.response?.data.message ?? "Failed to create staff";
//       toast.error(message);
//     },
//   });
// }

// // ============================================================================
// // AUTHENTICATION
// // ============================================================================

// /**
//  * Login mutation
//  * Server sets httpOnly cookies (accessToken & refreshToken)
//  */
// export function useStaffLogin() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: (credentials: LoginCredentials) =>
//       authService.login(credentials),
//     onSuccess: (data) => {
//       // If login was successful (not MFA), cache the staff data
//       if (data && "staff" in data && data.staff) {
//         queryClient.setQueryData(["currentUser"], data.staff);
//       }
//       // If MFA is required, don't cache anything yet
//     },
//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message = error.response?.data?.message ?? "Invalid credentials";
//       toast.error(message);
//     },
//   });
// }

// /**
//  * Get current authenticated staff
//  * This is the primary source of truth for auth state
//  */
// export function useStaff(initialData?: AuthStaff) {
//   return useQuery<AuthStaff>({
//     queryKey: ["currentUser"],
//     queryFn: authService.me,
//     initialData,
//     initialDataUpdatedAt: initialData ? Date.now() : undefined,
//     staleTime: 5 * 60 * 1000, // 5 minutes
//     gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
//     retry: false, // Don't retry on 401 - let interceptor handle it
//     refetchOnWindowFocus: false, // Prevent refetch on tab switch
//   });
// }

// /**
//  * Logout mutation
//  * Clears server-side cookies and client-side cache
//  */
// export function useLogout() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: authService.logout,
//     onSettled: () => {
//       // Clear all React Query cache
//       queryClient.clear();
      
//       // Note: authService.logout already handles redirect with window.location.href
//       // which forces a full page reload, ensuring the middleware sees the cleared cookie
//     },
//   });
// }

// /**
//  * Main auth hook - provides authentication state and actions
//  * Use this in your components that need auth info
//  */
// export function useAuth() {
//   const { data: staff, isLoading, error } = useStaff();

//   return {
//     staff,
//     isLoading,
//     isAuthenticated: !!staff && !error,
//     isError: !!error,
//   };
// }

// // ============================================================================
// // PROTECTED ROUTE HOOK
// // ============================================================================

// /**
//  * Hook to protect routes - redirects to login if not authenticated
//  * Use this in pages that require authentication
//  *
//  * @example
//  * ```tsx
//  * export default function DashboardPage() {
//  *   useRequireAuth();
//  *
//  *   return <div>Protected content</div>;
//  * }
//  * ```
//  */
// export function useRequireAuth() {
//   // No auth check - removed for testing
//   // This function does nothing now
// }

// // ============================================================================
// // PERMISSION CHECK HOOKS
// // ============================================================================

// /**
//  * Check if user has a specific permission
//  */
// export function useHasPermission(permission: string): boolean {
//   const { staff } = useAuth();

//   if (!staff?.permissions) return false;

//   return staff.permissions.includes(permission);
// }

// /**
//  * Check if user has any of the specified permissions
//  */
// export function useHasAnyPermission(permissions: string[]): boolean {
//   const { staff } = useAuth();

//   if (!staff?.permissions) return false;

//   return permissions.some((permission) =>
//     staff.permissions.includes(permission)
//   );
// }

// /**
//  * Check if user has all of the specified permissions
//  */
// export function useHasAllPermissions(permissions: string[]): boolean {
//   const { staff } = useAuth();

//   if (!staff?.permissions) return false;

//   return permissions.every((permission) =>
//     staff.permissions.includes(permission)
//   );
// }

// /**
//  * Check if user has a specific role
//  */
// export function useHasRole(role: string): boolean {
//   const { staff } = useAuth();

//   return staff?.role === role;
// }

// // ============================================================================
// // MFA HOOKS
// // ============================================================================
// export interface useIsMFAEnabledResult {
//   isMFAEnabled: boolean;
//   isLoading: boolean;
//   isError: boolean;
// }

// /**
//  * Hook to check if MFA is enabled for the current staff
//  */
// export function useIsMFAEnabled(): useIsMFAEnabledResult {
//   const { isLoading: isAuthLoading } = useAuth(); // Example line to show where isAuthLoading might come from

//   const {
//     data: isMFAEnabled,
//     isLoading: isQueryLoading,
//     isError,
//   } = useQuery<boolean>({
//     queryKey: ["mfa", "status"], // Correct key

//     queryFn: async () => {
//       const response = await authService.getMFAStatus();
//       return response;
//     },

//     staleTime: 5 * 60 * 1000, // 5 minutes
//     retry: false,
//   });

//   return {
//     isMFAEnabled: isMFAEnabled ?? false,
//     isLoading: isAuthLoading || isQueryLoading,
//     isError,
//   };
// }

// export function useSetupMFA() {
//   // Query client for invalidation
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: authService.setupMFA,
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["mfa", "setup"] });
//       toast.success("MFA setup initiated successfully");
//     },
//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message =
//         error.response?.data.message ?? "Failed to initiate MFA setup";
//       toast.error(message);
//     },
//   });
// }

// export function useConfirmAndEnableMFA() {
//   // Query client for invalidation
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: (token: string) => authService.confirmAndEnableMfa(token),
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["mfa", "status"] });
//       toast.success("MFA enabled successfully");
//     },
//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message = error.response?.data.message ?? "Failed to enable MFA";
//       toast.error(message);
//     },
//   });
// }

// export function useDisableMFA() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: (token: string) => authService.useDisableMFA(token),

//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["mfa", "status"] });
//       toast.success("MFA disabled successfully");
//     },

//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message = error.response?.data.message ?? "Failed to disable MFA";

//       // Log detailed info only in development or send to monitoring service
//       if (process.env.NODE_ENV === "development") {
//         console.error("Disable MFA error:", error);
//       } else {
//         // Send to external logging (e.g. Sentry)
//         // Sentry.captureException(error);
//       }
//     },
//   });
// }

// // Use verify mfa login hook
// export function useVerifyMfa() {
//   const router = useRouter();
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: ({
//       tempToken,
//       mfaCode,
//     }: {
//       tempToken: string;
//       mfaCode: string;
//     }) => authService.verifyMfaLogin(tempToken, mfaCode),
//     onSuccess: (data) => {
//       // The verify-mfa endpoint returns { staff: {...} } on success
//       // Cache the staff data immediately
//       if (data && "staff" in data && data.staff) {
//         queryClient.setQueryData(["currentUser"], data.staff);
//       toast.success("MFA verification successful");
//       window.location.href = "/platform/dashboard";
//       } else {
//         // If response structure is different, invalidate to refetch
//         queryClient.invalidateQueries({ queryKey: ["currentUser"] });
//       }
//     },
//     onError: (error: AxiosError<ApiErrorResponse>) => {
//       const message = error.response?.data.message ?? "MFA verification failed";
//       toast.error(message);
//     },
//   });
// }


"use client";

import { useEffect } from "react";

import { useRouter } from "next/navigation";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { authService } from "@/services/auth.service";
import type { AuthStaff, LoginCredentials } from "@/types/auth";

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
 * Initiate staff (send invitation email)
 */
export function useInitiateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.initiate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast.success("Invitation sent successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to send invitation";
      toast.error(message);
    },
  });
}

/**
 * Verify staff invitation token
 */
export function useVerifyStaffToken(token: string) {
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
 * Create staff (complete signup)
 */
export function useCreateStaff() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: authService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast.success("Account created successfully! Please log in.");
      router.push("/auth/login");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to create staff";
      toast.error(message);
    },
  });
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

/**
 * Login mutation
 * Server sets httpOnly cookies (accessToken & refreshToken)
 */
export function useStaffLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) =>
      authService.login(credentials),
    onSuccess: (data) => {
      if (data) {
        // Cache staff data immediately
        queryClient.setQueryData(["currentUser"], data);
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Invalid credentials";
      toast.error(message);
    },
  });
}

/**
 * Get current authenticated staff
 * This is the primary source of truth for auth state
 */
export function useStaff() {
  return useQuery<AuthStaff>({
    queryKey: ["currentUser"],
    queryFn: authService.me,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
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
  const { data: staff, isLoading, error } = useStaff();

  return {
    staff,
    isLoading,
    isAuthenticated: !!staff && !error,
    isError: !!error,
  };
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
  const { staff, isLoading, isError } = useAuth();

  useEffect(() => {
    // Don't redirect while loading
    if (isLoading) return;

    // Redirect if not authenticated
    if (isError || !staff) {
      toast.error("Please log in to continue");
      router.push("/auth/login");
    }
  }, [staff, isLoading, isError, router]);

  return { staff, isLoading };
}

// ============================================================================
// PERMISSION CHECK HOOKS
// ============================================================================

/**
 * Check if user has a specific permission
 */
export function useHasPermission(permission: string): boolean {
  const { staff } = useAuth();

  if (!staff?.permissions) return false;

  return staff.permissions.includes(permission);
}

/**
 * Check if user has any of the specified permissions
 */
export function useHasAnyPermission(permissions: string[]): boolean {
  const { staff } = useAuth();

  if (!staff?.permissions) return false;

  return permissions.some((permission) =>
    staff.permissions.includes(permission)
  );
}

/**
 * Check if user has all of the specified permissions
 */
export function useHasAllPermissions(permissions: string[]): boolean {
  const { staff } = useAuth();

  if (!staff?.permissions) return false;

  return permissions.every((permission) =>
    staff.permissions.includes(permission)
  );
}

/**
 * Check if user has a specific role
 */
export function useHasRole(role: string): boolean {
  const { staff } = useAuth();

  return staff?.role === role;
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
 * Hook to check if MFA is enabled for the current staff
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
      // Cache staff data immediately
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