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
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Flag to track if we're currently refreshing to prevent infinite loops
let isRefreshing = false;
// Queue to store failed requests while refreshing
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

// Process queued requests after refresh
const processQueue = (error: any = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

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
 * This handles failed requests. For 401 errors, we attempt to refresh the session
 * before redirecting to login. This prevents unnecessary logouts when the session
 * can be refreshed.
 */
api.interceptors.response.use(
  // 1. If the response is successful, just return it
  (response) => response,

  // 2. If an error occurs, handle it below
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Handle network or unknown errors (no response object)
    if (!error.response) {
      return Promise.reject(error);
    }

    // Check for 401 (Unauthorized) error
    if (error.response.status === 401) {
      const requestUrl = originalRequest?.url || "";
      const isLoginEndpoint = requestUrl.includes("/auth/login");
      const isMeEndpoint = requestUrl.includes("/auth/me");
      const isLogoutEndpoint = requestUrl.includes("/auth/logout");
      
      // Don't handle login/logout/me endpoints - let them handle their own errors
      // /auth/me is used to refresh session, so if it fails, session is dead
      if (isLoginEndpoint || isLogoutEndpoint || isMeEndpoint) {
        // If /auth/me returns 401, session is definitively dead - redirect to login
        if (isMeEndpoint && typeof window !== "undefined") {
          console.error("Session validation failed via /auth/me. Redirecting to login.");
          setTimeout(() => {
            window.location.href = "/auth/login";
          }, 100);
        }
        return Promise.reject(error);
      }

      // If we're already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            // Retry the original request after refresh
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      // Mark that we're refreshing
      isRefreshing = true;

      try {
        // Attempt to refresh/extend the session by calling /auth/me
        // The backend session guard will handle extending the session
        console.log("Session expired, attempting to refresh via /auth/me...");
        await api.get("/auth/me");
        
        console.log("Session refreshed successfully, retrying original request");
        
        // Process queued requests
        processQueue();
        
        // Retry the original request
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed - clear the queue and redirect to login
        console.error(
          "Failed to refresh session. Session is invalid or revoked. Redirecting to login.",
        );
        
        processQueue(refreshError);
        
        // In a session-based system, if refresh fails, the session is dead.
        // We force a redirect to the login page to clear local state and force re-auth.
        if (typeof window !== "undefined") {
          setTimeout(() => {
            window.location.href = "/auth/login";
          }, 100);
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Handle 500 errors - these might be transient database issues
    // Don't redirect to login on 500s, just log and reject
    if (error.response.status === 500) {
      const requestUrl = originalRequest?.url || "";
      const isMeEndpoint = requestUrl.includes("/auth/me");
      
      // If /auth/me returns 500, it's a backend issue, not an auth issue
      // Log it but don't redirect - let the user retry
      if (isMeEndpoint) {
        console.error(
          "Backend error during session validation (500). This may be a transient issue.",
          error.response.data
        );
        // Don't redirect on 500s - these are server errors, not auth failures
      }
      
      return Promise.reject(error);
    }

    // For all other errors (400, 403, etc.), just propagate them
    return Promise.reject(error);
  }
);

export default api;
