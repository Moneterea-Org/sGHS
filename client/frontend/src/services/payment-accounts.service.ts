import api from "@/lib/axios";

export interface PaymentAccount {
  id: string;
  type: "BANK_TRANSFER" | "MOBILE_MONEY";
  accountName: string;
  accountNumber: string;
  provider: string;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const paymentAccountsService = {
  // Get all platform payment accounts
  getPaymentAccounts: async (): Promise<PaymentAccount[]> => {
    const { data } = await api.get("/payment-accounts");
    // Handle both array and object responses
    if (Array.isArray(data)) {
      return data;
    }
    return data?.accounts || data || [];
  },
};

