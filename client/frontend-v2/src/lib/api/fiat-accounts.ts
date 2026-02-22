// lib/api/fiat-accounts.ts
import { apiClient } from "./client";
import { ApiError } from "@/lib/errors/types";
import type { AxiosError } from "axios";

/**
 * Type guard to check if error is an AxiosError with response
 */
function isAxiosError(
  error: unknown
): error is AxiosError<{ message?: string; statusCode?: number }> {
  return (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response: unknown }).response === "object" &&
    (error as { response: { status?: number } }).response?.status !== undefined
  );
}

/**
 * Type guard to check if error is an ApiError
 */
function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Check if error is a 404 (not found) error
 */
function isNotFoundError(error: unknown): boolean {
  if (isApiError(error)) {
    return error.statusCode === 404;
  }
  if (isAxiosError(error)) {
    return error.response?.status === 404;
  }
  return false;
}

export type FiatAccountType = "BANK" | "MOMO";

export interface FiatAccount {
  id: string;
  accountName: string;
  accountNumber: string;
  type: FiatAccountType;
  provider: string;
  currency: string;
  isVerified: boolean;
  isDefault: boolean;
  isActive: boolean;
  label?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFiatAccountRequest {
  type: FiatAccountType;
  accountName: string;
  accountNumber: string;
  provider: string;
  currency?: string;
  label?: string;
  description?: string;
}

export interface UpdateFiatAccountRequest {
  accountName?: string;
  label?: string;
  description?: string;
  isActive?: boolean;
}

export interface VerifyFiatAccountRequest {
  verificationCode: string;
}

export const fiatAccountsApi = {
  /**
   * Get all fiat accounts for the authenticated user
   */
  async getAll(type?: FiatAccountType): Promise<FiatAccount[]> {
    const params = type ? { type } : {};
    const response = await apiClient.get("/fiat-accounts", { params });
    return response.data;
  },

  /**
   * Get a single fiat account by ID
   */
  async getById(id: string): Promise<FiatAccount> {
    const response = await apiClient.get(`/fiat-accounts/${id}`);
    return response.data;
  },

  /**
   * Get default account by type
   */
  async getDefault(type: FiatAccountType): Promise<FiatAccount | null> {
    try {
      // Use validateStatus to treat 404 as a valid response (not an error)
      // This prevents the browser from logging it as an error in the console
      const response = await apiClient.get<FiatAccount>(`/fiat-accounts/default/${type}`, {
        validateStatus: (status) => status === 200 || status === 404,
      });
      
      // If 404, return null (no default account exists - this is expected, not an error)
      if (response.status === 404) {
        return null;
      }
      
      return response.data;
    } catch (error: unknown) {
      // Fallback error handling for any other errors
      if (isNotFoundError(error)) {
        return null;
      }
      throw error;
    }
  },

  /**
   * Create a new fiat account
   */
  async create(data: CreateFiatAccountRequest): Promise<{ message: string; account: FiatAccount }> {
    const response = await apiClient.post("/fiat-accounts", data);
    return response.data;
  },

  /**
   * Update a fiat account
   */
  async update(id: string, data: UpdateFiatAccountRequest): Promise<FiatAccount> {
    const response = await apiClient.patch(`/fiat-accounts/${id}`, data);
    return response.data;
  },

  /**
   * Verify fiat account ownership
   */
  async verify(id: string, data: VerifyFiatAccountRequest): Promise<{ message: string; verified: boolean }> {
    const response = await apiClient.post(`/fiat-accounts/verify/${id}`, data);
    return response.data;
  },

  /**
   * Resend verification code for fiat account
   */
  async resendVerification(fiatAccountId: string): Promise<{ message: string }> {
    const response = await apiClient.post(`/fiat-accounts/${fiatAccountId}/resend-verification`);
    return response.data;
  },

  /**
   * Set account as default
   */
  async setDefault(id: string): Promise<{ message: string }> {
    const response = await apiClient.patch(`/fiat-accounts/${id}/set-default`);
    return response.data;
  },

  /**
   * Delete a fiat account
   */
  async delete(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete(`/fiat-accounts/${id}`);
    return response.data;
  },

  /**
   * Get supported banks
   */
  async getSupportedBanks(): Promise<Array<{ name: string; value: string }>> {
    const response = await apiClient.get("/fiat-accounts/banks");
    return response.data;
  },

  /**
   * Get supported MoMo providers
   */
  async getSupportedMoMoProviders(): Promise<Array<{ name: string; code: string }>> {
    const response = await apiClient.get("/fiat-accounts/providers/momo");
    return response.data;
  },
};
