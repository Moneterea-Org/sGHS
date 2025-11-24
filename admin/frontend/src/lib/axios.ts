import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

// Define the shape of error responses from the API
interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

// Base Axios instance
// 'withCredentials: true' is CRITICAL: it ensures the HttpOnly session cookie
// ('_sghs_userId') is sent with every request and received with the response.
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

/**
 * ==============================
 * REQUEST INTERCEPTOR (Optional)
 * ==============================
 * This can be used to modify requests before they are sent (e.g., add a custom header)
 */
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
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
 */
api.interceptors.response.use(
  // 1. If the response is successful, just return it
  (response) => response,

  // 2. If an error occurs, handle it below
  async (error: AxiosError<ApiErrorResponse>) => {
    // Handle network or unknown errors (no response object)
    if (!error.response) {
      return Promise.reject(error);
    }

    // Check for 401 (Unauthorized) error
    if (error.response.status === 401) {
      console.error(
        "401 Unauthorized: Session is invalid or revoked. Redirecting to login.",
      );

      // In a session-based system, a 401 means the server killed the session.
      // We force a redirect to the login page to clear local state and force re-auth.
      // basePath is "/admin" so we need to include it
      if (typeof window !== "undefined") {
        window.location.href = "/admin/auth/login";
      }

      // Reject the original promise to prevent the calling function from proceeding
      return Promise.reject(error);
    }

    // For all other errors (400, 403, 500, etc.), just propagate them
    return Promise.reject(error);
  }
);

export default api;
