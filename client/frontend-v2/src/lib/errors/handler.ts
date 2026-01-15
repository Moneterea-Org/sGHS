  // lib/errors/handler.ts
  import { toast } from "sonner";
  import { ApiError, type ApiErrorResponse } from "./types";
  import { ERROR_MESSAGES } from "./messages";
  
  export class ErrorHandler {
  /**
   * Parse API error response
   */
  static parseApiError(error: unknown): ApiError {
    // If it's already an ApiError, return it
    if (error instanceof ApiError) {
      return error;
    }

    // Check if it's an Axios error
    if (
      typeof error === "object" &&
      error !== null &&
      "response" in error &&
      error.response &&
      typeof error.response === "object" &&
      "data" in error.response &&
      "status" in error.response
    ) {
      const axiosError = error as {
        response: {
          data: ApiErrorResponse;
          status: number;
        };
      };
      const data: ApiErrorResponse = axiosError.response.data;
      return new ApiError({
        message: data.message || ERROR_MESSAGES.UNKNOWN_ERROR,
        error: data.error,
        statusCode: data.statusCode || axiosError.response.status,
        errors: data.errors,
      });
    }

    // Network error (request was made but no response received)
    if (
      typeof error === "object" &&
      error !== null &&
      "request" in error &&
      error.request
    ) {
      return new ApiError({
        message: ERROR_MESSAGES.NETWORK_ERROR,
        statusCode: 0,
      });
    }

    // Other errors (Error objects, strings, etc.)
    const errorMessage =
      error instanceof Error
        ? error.message
        : typeof error === "string"
          ? error
          : ERROR_MESSAGES.UNKNOWN_ERROR;

    return new ApiError({
      message: errorMessage,
      statusCode: 500,
    });
  }
  
    /**
     * Get user-friendly error message
     */
    static getUserMessage(error: ApiError): string {
      // Check message content first (regardless of status code)
      const messageLower = error.message.toLowerCase();
      const errorLower = error.error?.toLowerCase() || "";
      
      // Check for credential-related errors
      if (
        messageLower.includes("credential") ||
        messageLower.includes("invalid email") ||
        messageLower.includes("invalid password") ||
        messageLower.includes("incorrect password") ||
        messageLower.includes("wrong password") ||
        errorLower.includes("unauthorized")
      ) {
        return ERROR_MESSAGES.INVALID_CREDENTIALS;
      }

      // Check for specific error types by status code
      if (error.statusCode === 401) {
        return ERROR_MESSAGES.SESSION_EXPIRED;
      }
  
      if (error.statusCode === 403) {
        return ERROR_MESSAGES.UNAUTHORIZED;
      }
  
      if (error.statusCode === 422 || error.statusCode === 400) {
        // If we have field-specific errors, return the first one
        if (error.errors && error.errors.length > 0) {
          return error.errors[0].message;
        }
        // Return the actual API message for 400/422 errors if available
        return error.message || ERROR_MESSAGES.VALIDATION_ERROR;
      }
  
      if (error.statusCode === 429) {
        return "Too many requests. Please slow down and try again.";
      }
  
      if (error.statusCode >= 500) {
        return ERROR_MESSAGES.SERVER_ERROR;
      }
  
      // Return the API message if available
      return error.message || ERROR_MESSAGES.UNKNOWN_ERROR;
    }
  
  /**
   * Show error toast notification
   */
  static showError(error: unknown, customTitle?: string): ApiError {
      const apiError = this.parseApiError(error);
      const userMessage = this.getUserMessage(apiError);
  
      toast.error(customTitle || "Error", {
        description: userMessage,
        duration: 5000,
      });
  
      return apiError;
    }
  
    /**
     * Show field-specific validation errors
     */
    static showValidationErrors(error: ApiError): Record<string, string> {
      const fieldErrors: Record<string, string> = {};
  
      if (error.errors && error.errors.length > 0) {
        error.errors.forEach((err) => {
          fieldErrors[err.field] = err.message;
        });
  
        // Also show a toast
        toast.error("Validation Error", {
          description: error.errors[0].message,
        });
      }
  
      return fieldErrors;
    }
  
  /**
   * Log error for debugging/monitoring
   */
  static logError(error: ApiError, context?: Record<string, unknown>): void {
      if (process.env.NODE_ENV === "development") {
        console.error("[Error]", {
          message: error.message,
          statusCode: error.statusCode,
          error: error.error,
          errors: error.errors,
          context,
        });
      }
  
      // In production, send to error tracking service
      // Example: Sentry, LogRocket, etc.
      if (process.env.NODE_ENV === "production") {
        // Sentry.captureException(error, { extra: context });
      }
    }
  }