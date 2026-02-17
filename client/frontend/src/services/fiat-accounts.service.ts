import api from "@/lib/axios";

export interface FiatAccount {
  id: string;
  type: "BANK" | "MOMO";
  accountName: string;
  accountNumber: string;
  provider: string;
  currency: string;
  balance?: string;
  isDefault: boolean;
  isActive: boolean;
  label?: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
}

export const fiatAccountsService = {
  // Get all user fiat accounts
  getFiatAccounts: async (): Promise<FiatAccount[]> => {
    const { data } = await api.get("/fiat-accounts");
    // Handle both array and object responses
    if (Array.isArray(data)) {
      return data;
    }
    return data?.accounts || data || [];
  },

  // Get default fiat account
  getDefaultFiatAccount: async (): Promise<FiatAccount | null> => {
    const accounts = await fiatAccountsService.getFiatAccounts();
    return accounts.find((acc) => acc.isDefault && acc.isActive) || accounts[0] || null;
  },

  // Resend verification code
  resendVerificationCode: async (accountId: string): Promise<{ message: string }> => {
    const { data } = await api.post(`/fiat-accounts/${accountId}/resend-verification`);
    return data;
  },
};

