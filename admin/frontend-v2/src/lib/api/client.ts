import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { ErrorHandler } from "@/lib/errors/handler";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40000/api";

if (process.env.NODE_ENV === "development") {
  console.log("[API Client] Base URL:", API_BASE_URL);
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    const apiError = ErrorHandler.parseApiError(error);
    const isAuthRoute = originalRequest?.url?.includes("/auth/");

    if (!isAuthRoute) {
      ErrorHandler.logError(apiError, {
        url: originalRequest?.url,
        method: originalRequest?.method,
      });
    }

    if (apiError.statusCode === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      try {
        await apiClient.get("/auth/validate");
        return apiClient(originalRequest);
      } catch (refreshError) {
        if (typeof window !== "undefined" && !window.location.pathname.includes("/auth/login")) {
          window.location.href = "/auth/login?reason=session_expired";
        }
        return Promise.reject(ErrorHandler.parseApiError(refreshError));
      }
    }

    return Promise.reject(apiError);
  }
);
