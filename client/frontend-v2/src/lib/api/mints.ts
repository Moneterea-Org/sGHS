// lib/api/mints.ts
import { apiClient } from "./client";
import { z } from "zod";

export const mintResponseSchema = z.object({
  id: z.string(),
  amount: z.string(),
  chainId: z.string(),
  walletId: z.string(),
  status: z.enum(["PENDING", "COMPLETED", "FAILED"]),
  transactionHash: z.string().optional(),
  createdAt: z.string(),
});

export type MintResponse = z.infer<typeof mintResponseSchema>;

export interface InitiateMintRequest {
  amount: string;
  chainId: string;
  walletId: string;
  fiatAccountId: string;
  paymentMethod: "BANK_TRANSFER" | "MOBILE_MONEY";
  paymentAccountId: string | undefined;
  depositReference: string;
  idempotencyKey: string;
}

export type MintStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";

export interface Mint {
  id: string;
  amount: number | string;
  currency: string;
  reference: string;
  description: string;
  status: MintStatus;
  metadata?: {
    balanceAfter?: number;
    chainId?: string;
    walletId?: string;
    transactionHash?: string;
  };
  createdAt: string;
  confirmedAt?: string;
  completedAt?: string;
}

export interface MintsResponse {
  transactions: Mint[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface GetMintsParams {
  limit?: number;
  offset?: number;
  status?: MintStatus;
}

export const mintSchema = z.object({
  id: z.string(),
  amount: z.union([z.number(), z.string()]),
  currency: z.string(),
  reference: z.string(),
  description: z.string(),
  status: z.enum(["PENDING", "COMPLETED", "FAILED", "CANCELLED"]),
  metadata: z
    .object({
      balanceAfter: z.number().optional(),
      chainId: z.string().optional(),
      walletId: z.string().optional(),
      transactionHash: z.string().optional(),
    })
    .optional(),
  createdAt: z.string(),
  confirmedAt: z.string().optional(),
  completedAt: z.string().optional(),
});

export const mintsApi = {
  /**
   * Mint sGHS tokens
   */
  async mint(data: InitiateMintRequest): Promise<MintResponse> {
    const response = await apiClient.post<MintResponse>("/transactions/token/initiate-mint", data);
    return response.data;
  },

  /**
   * Get mint transaction history
   */
  async getAll(params?: GetMintsParams): Promise<Mint[]> {
    const response = await apiClient.get<MintsResponse>("/transactions/token/mints", { params });
    return response.data.transactions;
  },
};

