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
  completedAt?: string | null;
  metadata?: Record<string, unknown> | null;
}

export type CompletedDeposit = PendingDeposit;

export interface PendingDepositsResponse {
  deposits: PendingDeposit[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface CompletedDepositsResponse {
  deposits: CompletedDeposit[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

interface DepositsListResponse {
  deposits: PendingDeposit[];
  total?: number;
  pagination?: PendingDepositsResponse["pagination"];
}

const toPagination = (
  data: DepositsListResponse,
  params?: { limit?: number; offset?: number },
): PendingDepositsResponse["pagination"] => {
  if (data.pagination) {
    return data.pagination;
  }

  const offset = params?.offset ?? 0;
  const limit = params?.limit ?? (data.deposits.length || 20);
  const total = data.total ?? data.deposits.length;

  return {
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
  };
};

export const fiatTransactionsApi = {
  async getPendingDeposits(params?: {
    limit?: number;
    offset?: number;
    userId?: string;
  }): Promise<PendingDepositsResponse> {
    const pendingParams = {
      ...params,
      status: "PENDING" as const,
    };

    try {
      const response = await apiClient.get<DepositsListResponse>(
        "/transactions/fiat/deposits",
        { params: pendingParams },
      );

      return {
        deposits: response.data.deposits,
        pagination: toPagination(response.data, params),
      };
    } catch {
      const response = await apiClient.get<PendingDepositsResponse>(
        "/fiat-transactions/deposits/pending",
        { params },
      );

      return response.data;
    }
  },
  async confirmDeposit(depositId: string): Promise<PendingDeposit> {
    const response = await apiClient.post<PendingDeposit>(`/fiat-transactions/deposit/${depositId}/confirm`);
    return response.data;
  },
  async rejectDeposit(depositId: string): Promise<PendingDeposit> {
    const response = await apiClient.post<PendingDeposit>(`/fiat-transactions/deposit/${depositId}/reject`);
    return response.data;
  },
  async getCompletedDeposits(params?: {
    limit?: number;
    offset?: number;
    userId?: string;
  }): Promise<CompletedDepositsResponse> {
    const completedParams = {
      ...params,
      status: "COMPLETED" as const,
    };

    try {
      const response = await apiClient.get<DepositsListResponse>(
        "/transactions/fiat/deposits",
        { params: completedParams },
      );

      return {
        deposits: response.data.deposits,
        pagination: toPagination(response.data, params),
      };
    } catch {
      const response = await apiClient.get<CompletedDepositsResponse>(
        "/fiat-transactions/deposits/completed",
        { params },
      );

      return response.data;
    }
  },
};
