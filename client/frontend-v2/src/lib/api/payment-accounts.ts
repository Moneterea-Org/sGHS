// lib/api/payment-accounts.ts
import { apiClient } from "./client";

export type PaymentMethod = "BANK_TRANSFER" | "MOBILE_MONEY";

export interface PaymentAccount {
  id: string;
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  isActive: boolean;
  instructions?: string;
  createdAt: string;
  updatedAt?: string;
}

export const paymentAccountsApi = {
  /**
   * Get all active payment accounts
   * @param paymentMethod - Optional filter by payment method type
   */
  async getAll(paymentMethod?: PaymentMethod): Promise<PaymentAccount[]> {
    const params = paymentMethod ? { paymentMethod } : {};
    const response = await apiClient.get("/payment-accounts", { params });
    return response.data;
  },

  /**
   * Get a single payment account by ID
   */
  async getById(id: string): Promise<PaymentAccount> {
    const response = await apiClient.get(`/payment-accounts/${id}`);
    return response.data;
  },
};

