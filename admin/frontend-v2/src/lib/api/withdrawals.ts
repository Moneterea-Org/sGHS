import { apiClient } from "./client";

export interface WithdrawalUser {
  id: string;
  email: string;
  name: string;
}

export interface WithdrawalWallet {
  address?: string | null;
  chainId?: string | null;
}

export interface WithdrawalSummary {
  id: string;
  user?: WithdrawalUser | null;
  amount: number;
  currency: string;
  status: string;
  toWallet?: WithdrawalWallet | null;
  txHash?: string | null;
  /** Transaction/deposit id reference for this withdrawal */
  transactionId?: string | null;
  createdAt: string;
  processedAt?: string | null;
  metadata?: Record<string, unknown> | null;
}

export type PendingWithdrawal = WithdrawalSummary;
export interface CompletedWithdrawal extends WithdrawalSummary {
  processedAt: string | null;
  txHash?: string | null;
}

export interface WithdrawalsListResponse<T> {
  withdrawals: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface ApproveWithdrawalRequest {
  approved: boolean;
  notes?: string;
}

// API methods (to be wired to backend later)
export const withdrawalsApi = {
  getPending: (params?: { limit?: number; offset?: number }) =>
    apiClient
      .get<WithdrawalsListResponse<PendingWithdrawal>>("/withdrawals/pending", { params })
      .then((r) => r.data),
  getCompleted: (params?: { limit?: number; offset?: number }) =>
    apiClient
      .get<WithdrawalsListResponse<CompletedWithdrawal>>("/withdrawals/completed", { params })
      .then((r) => r.data),
  approveWithdrawal: (withdrawalId: string, body: ApproveWithdrawalRequest) =>
    apiClient
      .post<{ success: boolean; message?: string }>(`/withdrawals/${withdrawalId}/approve`, body)
      .then((r) => r.data),
};
