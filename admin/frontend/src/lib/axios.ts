import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { trackApiPerformance } from "./performance";

// Define the shape of error responses from the API
interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

// Base Axios instance
// 'withCredentials: true' is CRITICAL: it ensures the HttpOnly session cookie
// ('_sghs_staffId') is sent with every request and received with the response.
// This allows the backend to validate and extend sessions automatically.
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Required for cookie-based authentication
});

/**
 * ==============================
 * REQUEST INTERCEPTOR
 * ==============================
 * This can be used to modify requests before they are sent (e.g., add a custom header)
 * Also tracks request start time for performance monitoring
 */
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Track request start time for performance monitoring
    // Store start time in a custom property on the config
    (config as InternalAxiosRequestConfig & { _startTime?: number })._startTime = Date.now();
    
    // We can add logic here if needed, but for cookie-based auth, it's often empty.
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * ==============================
 * RESPONSE INTERCEPTOR
 * ==============================
 * This handles failed requests. Since we are using server-side sessions,
 * a 401 means the session is definitively dead (expired, inactive, or revoked).
 * We do not attempt a refresh; we redirect to login immediately.
 * 
 * Exception: Public auth endpoints (login, create, verify-token) should not
 * trigger redirects as they are expected to return 401 for invalid credentials.
 */
api.interceptors.response.use(
  // 1. If the response is successful, just return it
  (response) => {
    // Track API performance for successful requests
    const startTime = (response.config as InternalAxiosRequestConfig & { _startTime?: number })._startTime;
    if (startTime) {
      const duration = Date.now() - startTime;
      const endpoint = response.config.url || response.config.baseURL || "unknown";
      trackApiPerformance(endpoint, duration, response.status);
    }
    return response;
  },

  // 2. If an error occurs, handle it below
  async (error: AxiosError<ApiErrorResponse>) => {
    // Track API performance for failed requests
    const startTime = error.config
      ? (error.config as InternalAxiosRequestConfig & { _startTime?: number })._startTime
      : undefined;
    if (startTime) {
      const duration = Date.now() - startTime;
      const endpoint = error.config?.url || error.config?.baseURL || "unknown";
      const status = error.response?.status || 0;
      trackApiPerformance(endpoint, duration, status);
    }

    // Handle network or unknown errors (no response object)
    if (!error.response) {
      return Promise.reject(error);
    }

    // Check for 401 (Unauthorized) error
    if (error.response.status === 401) {
      // List of public endpoints that should NOT trigger redirects
      // These endpoints are expected to return 401 for invalid credentials/tokens
      const publicAuthEndpoints = [
        "/auth/login",
        "/auth/create",
        "/auth/verify-token",
        "/auth/verify-mfa",
      ];

      // Get the request URL from the error config
      const requestUrl = error.config?.url || "";
      const isPublicAuthEndpoint = publicAuthEndpoints.some((endpoint) =>
        requestUrl.includes(endpoint)
      );

      // Only redirect if it's NOT a public auth endpoint
      if (!isPublicAuthEndpoint) {
        const errorMessage =
          error.response?.data?.message ||
          "Session expired. Please log in again.";

        console.log(
          "401 Unauthorized: Session expired or invalid. Redirecting to login.",
          {
            message: errorMessage,
            url: requestUrl,
          },
        );

        // In a session-based system, a 401 means the server killed the session.
        // We force a redirect to the login page to clear local state and force re-auth.
        if (typeof window !== "undefined") {
          // Clear any cached data before redirecting
          try {
            // Clear React Query cache
            if (window.localStorage) {
              // Optionally clear localStorage if needed
            }
          } catch (e) {
            // Ignore localStorage errors
          }

          // Redirect to login page
          window.location.href = "/auth/login";
        }
      } else {
        // For public auth endpoints, just log and reject without redirecting
        console.log(
          `401 Unauthorized on public endpoint ${requestUrl}. Not redirecting.`,
        );
      }

      // Reject the original promise to prevent the calling function from proceeding
      return Promise.reject(error);
    }

    // For all other errors (400, 403, 500, etc.), just propagate them
    return Promise.reject(error);
  }
);

export default api;
