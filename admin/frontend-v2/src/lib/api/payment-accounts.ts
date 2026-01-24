import { apiClient } from "./client";

export type PaymentMethod = "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD";

export interface PaymentAccount {
  id: string;
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  isActive: boolean;
  currency: string;
  instructions?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentAccountRequest {
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  currency?: string;
  instructions?: string;
}

export interface UpdatePaymentAccountRequest {
  provider?: string;
  accountName?: string;
  accountNumber?: string;
  isActive?: boolean;
  instructions?: string;
}

export const paymentAccountsApi = {
  async getAll(paymentMethod?: PaymentMethod, includeInactive?: boolean): Promise<PaymentAccount[]> {
    const params = new URLSearchParams();
    if (paymentMethod) params.append("paymentMethod", paymentMethod);
    if (includeInactive) params.append("includeInactive", "true");

    const response = await apiClient.get<PaymentAccount[]>(`/payment-accounts?${params.toString()}`);
    return response.data;
  },

  async getById(accountId: string): Promise<PaymentAccount> {
    const response = await apiClient.get<PaymentAccount>(`/payment-accounts/${accountId}`);
    return response.data;
  },

  async create(data: CreatePaymentAccountRequest): Promise<PaymentAccount> {
    const response = await apiClient.post<PaymentAccount>("/payment-accounts", data);
    return response.data;
  },

  async update(accountId: string, data: UpdatePaymentAccountRequest): Promise<PaymentAccount> {
    const response = await apiClient.patch<PaymentAccount>(`/payment-accounts/${accountId}`, data);
    return response.data;
  },

  async delete(accountId: string): Promise<void> {
    await apiClient.delete(`/payment-accounts/${accountId}`);
  },

  async toggleStatus(accountId: string): Promise<PaymentAccount> {
    const response = await apiClient.patch<PaymentAccount>(`/payment-accounts/${accountId}/toggle`);
    return response.data;
  },

  async getSupportedBanks(): Promise<Array<{ name: string; value: string }>> {
    const response = await apiClient.get<Array<{ name: string; value: string }>>("/payment-accounts/banks");
    return response.data;
  },

  async addSupportedBanks(banks: string[]): Promise<{ message: string }> {
    const response = await apiClient.post<{ message: string }>("/payment-accounts/banks", banks);
    return response.data;
  },

  async deleteSupportedBank(value: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/payment-accounts/banks/${encodeURIComponent(value)}`);
    return response.data;
  },
};
