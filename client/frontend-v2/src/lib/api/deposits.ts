// lib/api/deposits.ts
import { z } from "zod";
import { apiClient } from "./client";
import { type PaymentMethod } from "./payment-accounts";

export interface InitiateDepositRequest {
  fiatAmount: number | string;
  fiatAccountId: string;
  paymentMethod: PaymentMethod;
  paymentAccountId: string;
  referenceNumber?: string;
}

export interface DepositResponse {
  id: string;
  status: string;
  fiatAmount: string;
  // ... other deposit fields
}

export type DepositStatus = 
  | "PENDING" 
  | "PROCESSING" 
  | "CONFIRMED" 
  | "COMPLETED" 
  | "FAILED" 
  | "CANCELLED" 
  | "EXPIRED" 
  | "REFUNDED" 
  | "AWAITING_PAYMENT";

export interface Deposit {
  id: string;
  amount: number | string;
  currency: string;
  reference: string;
  description: string;
  status: DepositStatus;
  account: {
    accountName: string;
    provider: string;
    type: "BANK" | "MOMO";
  };
  createdAt: string;
  completedAt?: string;
}

export interface DepositsResponse {
  deposits: Deposit[];
  total: number;
}

export interface GetDepositsParams {
  status?: DepositStatus;
}

/** Statuses that indicate a deposit is still pending/awaiting verification */
export const PENDING_DEPOSIT_STATUSES: DepositStatus[] = [
  "PENDING",
  "AWAITING_PAYMENT",
  "PROCESSING",
];

export const depositSchema = z.object({
  id: z.string(),
  amount: z.union([z.number(), z.string()]),
  currency: z.string(),
  reference: z.string(),
  description: z.string(),
  status: z.enum([
    "PENDING",
    "PROCESSING",
    "CONFIRMED",
    "COMPLETED",
    "FAILED",
    "CANCELLED",
    "EXPIRED",
    "REFUNDED",
    "AWAITING_PAYMENT",
  ]),
  account: z.object({
    accountName: z.string(),
    provider: z.string(),
    type: z.enum(["BANK", "MOMO"]),
  }),
  createdAt: z.string(),
  completedAt: z.string().optional(),
});

export const depositsApi = {
  /**
   * Get deposit transaction history
   */
  async getAll(params?: GetDepositsParams): Promise<Deposit[]> {
    const response = await apiClient.get<DepositsResponse>("/transactions/fiat/deposits", { params });
    return response.data.deposits;
  },

  /**
   * Initiate a fiat deposit
   */
  async initiate(data: InitiateDepositRequest): Promise<DepositResponse> {
    const response = await apiClient.post("/transactions/fiat/deposit/initiate", data);
    return response.data;
  },
};

