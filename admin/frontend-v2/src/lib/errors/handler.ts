import { toast } from "sonner";
import { ApiError, type ApiErrorResponse } from "./types";
import { ERROR_MESSAGES } from "./messages";

export class ErrorHandler {
  static parseApiError(error: unknown): ApiError {
    if (error instanceof ApiError) {
      return error;
    }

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

  static getUserMessage(error: ApiError): string {
    const messageLower = error.message.toLowerCase();
    const errorLower = error.error?.toLowerCase() || "";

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

    if (error.statusCode === 401) {
      return ERROR_MESSAGES.SESSION_EXPIRED;
    }

    if (error.statusCode === 403) {
      return ERROR_MESSAGES.UNAUTHORIZED;
    }

    if (error.statusCode === 422 || error.statusCode === 400) {
      if (error.errors && error.errors.length > 0) {
        return error.errors[0].message;
      }
      return error.message || ERROR_MESSAGES.VALIDATION_ERROR;
    }

    if (error.statusCode >= 500) {
      return ERROR_MESSAGES.SERVER_ERROR;
    }

    return error.message || ERROR_MESSAGES.UNKNOWN_ERROR;
  }

  static showError(error: unknown, customTitle?: string): ApiError {
    const apiError = this.parseApiError(error);
    const userMessage = this.getUserMessage(apiError);

    toast.error(customTitle || "Error", {
      description: userMessage,
      duration: 5000,
    });

    return apiError;
  }

  static logError(error: ApiError, context?: Record<string, unknown>): void {
    // Normalize to avoid crashes when non-ApiError is passed
    const message = (error as any)?.message ?? "Unknown error";
    const statusCode = (error as any)?.statusCode ?? 500;
    const errorField = (error as any)?.error ?? (typeof error === "string" ? error : "Unknown");

    if (process.env.NODE_ENV === "development") {
      const logObj: any = { message, statusCode, error: errorField };
      if ((error as any)?.errors) logObj.errors = (error as any).errors;
      if (context) logObj.context = context;
      console.error("[Error]", logObj);
    }
  }
}
