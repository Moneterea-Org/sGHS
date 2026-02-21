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
  mintId: string;
  idempotencyKey: string;
  notes?: string;
}

export type RetryMintRequest = ApproveMintRequest;

export interface ApproveMintResponse {
  success: boolean;
  message?: string;
  mintId?: string;
}

type MintStatusFilter = "INITIATED" | "PENDING" | "FAILED" | "COMPLETED";

interface BackendMintTransaction {
  id: string;
  amount: string | number;
  currency?: string | null;
  status?: string | null;
  txHash?: string | null;
  depositId?: string | null;
  chainId?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  deposit?: {
    id: string;
    fiatAmount: string | number;
    fiatCurrency: string;
    paymentReference?: string | null;
    paymentMethod?: string | null;
    fiatAccount?: {
      id: string;
      accountName: string;
      accountNumber: string;
      provider: string;
      type: string;
    } | null;
  } | null;
}

interface BackendMintsResponse {
  transactions: BackendMintTransaction[];
  pagination: MintsListResponse<MintSummary>["pagination"];
}

const normalizeAmount = (value: string | number | undefined | null) => {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const normalizeMint = (transaction: BackendMintTransaction): MintSummary => {
  const amount = normalizeAmount(transaction.amount);
  const fiatAmount = transaction.deposit?.fiatAmount ? normalizeAmount(transaction.deposit.fiatAmount) : amount;

  return {
    id: transaction.id,
    user: transaction.user
      ? {
          id: transaction.user.id,
          email: transaction.user.email,
          name: `${transaction.user.firstName} ${transaction.user.lastName}`.trim(),
        }
      : null,
    fiatAmount,
    cryptoAmount: amount,
    currency: transaction.deposit?.fiatCurrency || transaction.currency || "GHS",
    status: transaction.status ?? "PENDING",
    depositId: transaction.depositId ?? null,
    fromAccount: transaction.deposit?.fiatAccount
      ? {
          provider: transaction.deposit.fiatAccount.provider,
          accountNumber: transaction.deposit.fiatAccount.accountNumber,
          accountName: transaction.deposit.fiatAccount.accountName,
        }
      : null,
    chainId: transaction.chainId ?? null,
    txHash: transaction.txHash ?? null,
    createdAt: transaction.createdAt,
    completedAt: transaction.completedAt ?? transaction.confirmedAt ?? null,
    metadata: transaction.metadata ?? null,
  };
};

const getMintsByStatus = async (
  status: MintStatusFilter,
  params?: { limit?: number; offset?: number },
): Promise<MintsListResponse<MintSummary>> => {
  const queryParams = {
    ...params,
    status,
  };

  try {
    const response = await apiClient.get<BackendMintsResponse>("/transactions/token/mints", { params: queryParams });

    return {
      mints: response.data.transactions.map(normalizeMint),
      pagination: response.data.pagination,
    };
  } catch (error: unknown) {
    const statusCode =
      typeof error === "object" && error !== null && "statusCode" in error
        ? Number((error as { statusCode?: number }).statusCode)
        : undefined;

    if (statusCode === 401 || statusCode === 404) {
      if (statusCode === 404 && process.env.NODE_ENV !== "production") {
        console.warn(
          `[mintsApi] GET /transactions/token/mints returned 404 for status=${status}. Returning empty result.`,
        );
      }

      const limit = params?.limit ?? 20;
      const offset = params?.offset ?? 0;

      return {
        mints: [],
        pagination: {
          total: 0,
          limit,
          offset,
          hasMore: false,
        },
      };
    }

    throw error;
  }
};

export const mintsApi = {
  getInitiated: (params?: { limit?: number; offset?: number }) =>
    getMintsByStatus("INITIATED", params) as Promise<MintsListResponse<InitiatedMint>>,
  getPending: (params?: { limit?: number; offset?: number }) =>
    getMintsByStatus("PENDING", params) as Promise<MintsListResponse<PendingMint>>,
  getFailed: (params?: { limit?: number; offset?: number }) =>
    getMintsByStatus("FAILED", params) as Promise<MintsListResponse<FailedMint>>,
  getCompleted: (params?: { limit?: number; offset?: number }) =>
    getMintsByStatus("COMPLETED", params) as Promise<MintsListResponse<CompletedMint>>,
  approveMint: (body: ApproveMintRequest) =>
    apiClient.post<ApproveMintResponse>(`/transactions/token/mint`, body).then((r) => r.data),
  retryMint: (body: RetryMintRequest) =>
    apiClient.post<ApproveMintResponse>(`/transactions/token/mint`, body).then((r) => r.data),
  archiveMint: (mintId: string) => apiClient.post<{ success: boolean }>(`/mints/${mintId}/archive`).then((r) => r.data),
};
