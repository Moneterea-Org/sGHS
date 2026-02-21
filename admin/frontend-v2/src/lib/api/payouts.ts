import { apiClient } from "./client";

export interface PayoutUser {
  id: string;
  email: string;
  name: string;
}

export interface PayoutRecipient {
  provider?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
  bankCode?: string | null;
}

export interface PayoutSummary {
  id: string;
  user?: PayoutUser | null;
  amount: number;
  currency: string;
  status: string;
  recipient?: PayoutRecipient | null;
  reference?: string | null;
  redemptionId?: string | null;
  /** Transaction/deposit id that led to this payout (e.g. redemption transaction) */
  transactionId?: string | null;
  createdAt: string;
  processedAt?: string | null;
  paidAt?: string | null;
  metadata?: Record<string, unknown> | null;
}

export type PendingPayout = PayoutSummary;
export interface CompletedPayout extends PayoutSummary {
  processedAt: string | null;
  paidAt?: string | null;
  payoutReference?: string | null;
}

export interface PayoutsListResponse<T> {
  payouts: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface ApprovePayoutRequest {
  approved: boolean;
  notes?: string;
}

export interface MarkPaidRequest {
  payoutReference?: string;
  paidAt?: string;
}

// API methods (to be wired to backend later)
export const payoutsApi = {
  getPending: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<PayoutsListResponse<PendingPayout>>("/payouts/pending", { params }).then((r) => r.data),
  getCompleted: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<PayoutsListResponse<CompletedPayout>>("/payouts/completed", { params }).then((r) => r.data),
  approvePayout: (payoutId: string, body: ApprovePayoutRequest) =>
    apiClient.post<{ success: boolean; message?: string }>(`/payouts/${payoutId}/approve`, body).then((r) => r.data),
  markPaid: (payoutId: string, body: MarkPaidRequest) =>
    apiClient.post<{ success: boolean; message?: string }>(`/payouts/${payoutId}/mark-paid`, body).then((r) => r.data),
};
