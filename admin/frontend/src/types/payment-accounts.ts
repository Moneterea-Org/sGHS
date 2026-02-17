export type PaymentMethod = "BANK_TRANSFER" | "MOBILE_MONEY";

export interface PaymentAccount {
  id: string;
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  instructions?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentAccountDto {
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  currency?: string;
  instructions?: string;
}

export interface UpdatePaymentAccountDto {
  provider?: string;
  accountName?: string;
  accountNumber?: string;
  isActive?: boolean;
  instructions?: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

