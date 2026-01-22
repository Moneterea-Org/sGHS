import { apiClient } from "./client";

export interface RedemptionUser {
  id: string;
  email: string;
  name: string;
  kycStatus?: string;
}

export interface RedemptionWallet {
  address?: string | null;
}

export interface RedemptionAccount {
  type?: string | null;
  provider?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
}

export interface RedemptionSummary {
  id: string;
  user: RedemptionUser;
  cryptoAmount: number;
  fiatAmount: number;
  processingFee: number;
  currency: string;
  fromWallet?: RedemptionWallet | null;
  toAccount?: RedemptionAccount | null;
  status: string;
  redeemMethod?: string | null;
  chainId?: string | null;
  userTxHash?: string | null;
  blockExplorer?: string | null;
  receivedAt?: string | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
}

export type InitiatedRedemption = RedemptionSummary;
export type PendingRedemption = RedemptionSummary;
export interface FailedRedemption extends RedemptionSummary {
  failureReason?: string | null;
  failedAt?: string | null;
}

export interface InitiatedRedemptionsResponse {
  redemptions: InitiatedRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface PendingRedemptionsResponse {
  redemptions: PendingRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface FailedRedemptionsResponse {
  redemptions: FailedRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface ConfirmRedemptionRequest {
  confirmed: boolean;
  notes?: string;
}

export interface ConfirmRedemptionResponse {
  success: boolean;
  message?: string;
  redeemId?: string;
  burnTxHash?: string;
  blockExplorer?: string;
  nextStep?: string;
  payoutDetails?: {
    amount: number;
    currency: string;
    account: {
      provider: string;
      accountNumber: string;
      accountName: string;
    } | null;
  };
}

export interface RefundRedemptionResponse {
  success: boolean;
  message?: string;
  redeemId?: string;
  amount?: number;
  chainId?: string;
}

export interface CheckRedemptionTransactionResponse {
  found: boolean;
  matches?: boolean;
  txHash?: string;
  blockNumber?: number;
  details?: {
    from: string;
    to: string;
    amount: number;
    expectedAmount: number;
    amountDiff: number;
  };
  error?: string;
}

export interface ForceCheckRedemptionResponse {
  success: boolean;
  found: boolean;
  message?: string;
  txHash?: string;
  blockNumber?: number;
  error?: string;
}

export const redemptionsApi = {
  async getInitiatedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<InitiatedRedemptionsResponse>("/staff/redemptions/initiated", {
      params,
    });
    return response.data;
  },
  async getPendingRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<PendingRedemptionsResponse>("/staff/redemptions/pending", {
      params,
    });
    return response.data;
  },
  async getFailedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<FailedRedemptionsResponse>("/staff/redemptions/failed", {
      params,
    });
    return response.data;
  },
  async confirmRedemption(redemptionId: string, payload: ConfirmRedemptionRequest) {
    const response = await apiClient.post<ConfirmRedemptionResponse>(
      `/staff/redemptions/${redemptionId}/confirm`,
      payload,
    );
    return response.data;
  },
  async refundRedemption(redemptionId: string) {
    const response = await apiClient.post<RefundRedemptionResponse>(
      `/staff/redemptions/${redemptionId}/refund`,
    );
    return response.data;
  },
  async checkRedemptionTransaction(redemptionId: string, txHash?: string) {
    const response = await apiClient.post<CheckRedemptionTransactionResponse>(
      `/staff/redemptions/${redemptionId}/check-tx`,
      txHash ? { txHash } : {},
    );
    return response.data;
  },
  async forceCheckRedemption(redemptionId: string) {
    const response = await apiClient.post<ForceCheckRedemptionResponse>(
      `/staff/redemptions/${redemptionId}/force-check`,
    );
    return response.data;
  },
};
