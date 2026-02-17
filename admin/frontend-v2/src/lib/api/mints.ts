import { apiClient } from "./client";

export interface MintUser {
  id: string;
  email: string;
  name: string;
}

export interface MintDepositAccount {
  provider?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
}

export interface MintSummary {
  id: string;
  user?: MintUser | null;
  fiatAmount: number;
  cryptoAmount: number;
  currency: string;
  status: string;
  depositId?: string | null;
  fromAccount?: MintDepositAccount | null;
  chainId?: string | null;
  txHash?: string | null;
  createdAt: string;
  completedAt?: string | null;
  metadata?: Record<string, unknown> | null;
}

export type InitiatedMint = MintSummary;
export type PendingMint = MintSummary;
export interface FailedMint extends MintSummary {
  failureReason?: string | null;
  failedAt?: string | null;
}
export interface CompletedMint extends MintSummary {
  completedAt: string | null;
  txHash?: string | null;
}

export interface MintsListResponse<T> {
  mints: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface ApproveMintRequest {
  approved: boolean;
  notes?: string;
}

export interface ApproveMintResponse {
  success: boolean;
  message?: string;
  mintId?: string;
}

// API methods (to be wired to backend later)
export const mintsApi = {
  getInitiated: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<MintsListResponse<InitiatedMint>>("/mints/initiated", { params }).then((r) => r.data),
  getPending: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<MintsListResponse<PendingMint>>("/mints/pending", { params }).then((r) => r.data),
  getFailed: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<MintsListResponse<FailedMint>>("/mints/failed", { params }).then((r) => r.data),
  getCompleted: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<MintsListResponse<CompletedMint>>("/mints/completed", { params }).then((r) => r.data),
  approveMint: (mintId: string, body: ApproveMintRequest) =>
    apiClient.post<ApproveMintResponse>(`/mints/${mintId}/approve`, body).then((r) => r.data),
  retryMint: (mintId: string, notes?: string) =>
    apiClient.post<ApproveMintResponse>(`/mints/${mintId}/retry`, { notes }).then((r) => r.data),
  archiveMint: (mintId: string) =>
    apiClient.post<{ success: boolean }>(`/mints/${mintId}/archive`).then((r) => r.data),
};
