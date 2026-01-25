// lib/api/client.ts
import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { ErrorHandler } from "@/lib/errors/handler";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

// Log API URL in development for debugging
if (process.env.NODE_ENV === "development") {
  console.log("[API Client] Base URL:", API_BASE_URL);
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Important: Send cookies with requests
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30 second timeout
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor with unified error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Parse the error using ErrorHandler
    const apiError = ErrorHandler.parseApiError(error);

    // Skip interceptor for all /auth/* routes (they're meant to fail if not authenticated)
    const isAuthRoute = originalRequest?.url?.includes("/auth/");
    
    // Skip logging 404 errors for default fiat account routes (not an error, just means no account exists)
    const isDefaultFiatAccountRoute = originalRequest?.url?.includes("/fiat-accounts/default/");

    // Log the error for debugging/monitoring (skip logging for auth routes and expected 404s)
    if (!isAuthRoute && !(isDefaultFiatAccountRoute && apiError.statusCode === 404)) {
      ErrorHandler.logError(apiError, {
        url: originalRequest?.url,
        method: originalRequest?.method,
      });
    }
    
    // Handle 401 errors (unauthorized) - try to refresh session
    if (apiError.statusCode === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      try {
        // Try to validate session (lightweight check)
        await apiClient.get("/auth/validate");
        // Retry original request
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Session refresh failed, redirect to login (only if not already on login page)
        if (typeof window !== "undefined" && !window.location.pathname.includes("/auth/login")) {
          window.location.href = "/auth/login?reason=session_expired";
        }
        // Return the parsed errbogac58656@gopicta.comor instead of raw error
        return Promise.reject(apiError);
      }
    }

    // Return parsed ApiError for consistent error handling
    return Promise.reject(apiError);
  }
);