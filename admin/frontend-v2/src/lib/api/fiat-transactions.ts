import { apiClient } from "./client";

export interface PendingDeposit {
  id: string;
  user: {
    id: string;
    email: string;
    name: string;
    phone?: string | null;
  };
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentReference?: string | null;
  fiatAccount?: {
    accountName?: string | null;
    accountNumber?: string | null;
    provider?: string | null;
    type?: string | null;
  } | null;
  status: string;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
}

export interface PendingDepositsResponse {
  deposits: PendingDeposit[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export const fiatTransactionsApi = {
  async getPendingDeposits(params?: {
    limit?: number;
    offset?: number;
    userId?: string;
  }): Promise<PendingDepositsResponse> {
    const response = await apiClient.get<PendingDepositsResponse>(
      "/fiat-transactions/deposits/pending",
      { params },
    );
    return response.data;
  },
  async confirmDeposit(depositId: string): Promise<PendingDeposit> {
    const response = await apiClient.post<PendingDeposit>(`/fiat-transactions/deposit/${depositId}/confirm`);
    return response.data;
  },
  async rejectDeposit(depositId: string): Promise<PendingDeposit> {
    const response = await apiClient.post<PendingDeposit>(`/fiat-transactions/deposit/${depositId}/reject`);
    return response.data;
  },
};
