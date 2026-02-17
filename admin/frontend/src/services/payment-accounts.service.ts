import api from "@/lib/axios";
import { PaymentAccount, CreatePaymentAccountDto, UpdatePaymentAccountDto, PaymentMethod } from "@/types/payment-accounts";

export const paymentAccountsService = {
  // Get all payment accounts
  getAll: async (paymentMethod?: PaymentMethod, includeInactive?: boolean): Promise<PaymentAccount[]> => {
    const params = new URLSearchParams();
    if (paymentMethod) params.append("paymentMethod", paymentMethod);
    if (includeInactive) params.append("includeInactive", "true");
    
    const { data } = await api.get(`/payment-accounts?${params.toString()}`);
    return data;
  },

  // Get single payment account
  getById: async (id: string): Promise<PaymentAccount> => {
    const { data } = await api.get(`/payment-accounts/${id}`);
    return data;
  },

  // Create payment account
  create: async (dto: CreatePaymentAccountDto): Promise<PaymentAccount> => {
    const { data } = await api.post("/payment-accounts", dto);
    return data;
  },

  // Update payment account
  update: async (id: string, dto: UpdatePaymentAccountDto): Promise<PaymentAccount> => {
    const { data } = await api.patch(`/payment-accounts/${id}`, dto);
    return data;
  },

  // Delete payment account
  delete: async (id: string): Promise<void> => {
    await api.delete(`/payment-accounts/${id}`);
  },

  // Get supported banks
  getSupportedBanks: async (): Promise<Array<{ name: string; value: string }>> => {
    const { data } = await api.get("/payment-accounts/banks");
    return data;
  },

  // Add supported banks
  addSupportedBanks: async (banks: string[]): Promise<{ message: string }> => {
    const { data } = await api.post("/payment-accounts/banks", banks);
    return data;
  },
};

