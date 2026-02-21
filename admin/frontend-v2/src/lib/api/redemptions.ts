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
  /** Mint ID (from the mint that preceded this redemption flow) */
  mintId?: string | null;
  /** Deposit / transaction ID */
  depositId?: string | null;
}

export type InitiatedRedemption = RedemptionSummary;
export type PendingRedemption = RedemptionSummary;
export interface FailedRedemption extends RedemptionSummary {
  failureReason?: string | null;
  failedAt?: string | null;
}
export interface CompletedRedemption extends RedemptionSummary {
  completedAt?: string | null;
  payoutReference?: string | null;
  payoutDate?: string | null;
}
export interface BurnedRedemption extends RedemptionSummary {
  burnedAt?: string | null;
  burnTxHash?: string | null;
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

export interface CompletedRedemptionsResponse {
  redemptions: CompletedRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface BurnedRedemptionsResponse {
  redemptions: BurnedRedemption[];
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

export interface CompleteRedemptionRequest {
  payoutReference: string;
  payoutProvider?: string;
  payoutDate?: string;
  notes?: string;
}

export interface CompleteRedemptionResponse {
  success: boolean;
  message?: string;
  redeemId?: string;
  user?: {
    email: string;
    name: string;
  };
  amount?: number;
  payoutReference?: string;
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

export interface ReviewAmountMismatchRequest {
  action: 'ACCEPT' | 'REJECT' | 'REFUND';
  notes?: string;
}

export interface ReviewAmountMismatchResponse {
  success: boolean;
  action: 'ACCEPT' | 'REJECT' | 'REFUND';
  message: string;
  redemption: {
    id: string;
    expectedAmount: string;
    receivedAmount: string;
    difference: string;
    refundAmount?: string;
  };
}

export interface AmountMismatchRedemption extends RedemptionSummary {
  expectedAmount: number;
  receivedAmount: number;
  difference: number;
  differencePercentage: string;
  requiresAdminReview: true;
  amountMatch: 'OVERPAYMENT' | 'UNDERPAYMENT';
}

export interface ApprovedRedemption extends RedemptionSummary {
  approvedAt: string;
  approvedBy: string;
}

export interface BurningRedemption extends RedemptionSummary {
  burnTxHash: string;
  burnedAt: string;
}

export interface PayoutInitiatedRedemption extends RedemptionSummary {
  payoutReference: string;
  payoutDate: string;
  payoutInitiatedAt: string;
}

export interface RejectedRedemption extends RedemptionSummary {
  rejectedAt: string;
  rejectedBy: string;
  rejectionReason?: string;
}

export interface AmountMismatchRedemptionsResponse {
  redemptions: AmountMismatchRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface ApprovedRedemptionsResponse {
  redemptions: ApprovedRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface BurningRedemptionsResponse {
  redemptions: BurningRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface PayoutInitiatedRedemptionsResponse {
  redemptions: PayoutInitiatedRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface RejectedRedemptionsResponse {
  redemptions: RejectedRedemption[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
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
  async getCompletedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<CompletedRedemptionsResponse>("/staff/redemptions/completed", {
      params,
    });
    return response.data;
  },
  async getBurnedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<BurnedRedemptionsResponse>("/staff/redemptions/burned", {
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
  async completeRedemption(redemptionId: string, payload: CompleteRedemptionRequest) {
    const response = await apiClient.post<CompleteRedemptionResponse>(
      `/staff/redemptions/${redemptionId}/complete`,
      payload,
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
  async getAmountMismatchRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<AmountMismatchRedemptionsResponse>("/staff/redemptions/amount-mismatch", {
      params,
    });
    return response.data;
  },
  async reviewAmountMismatch(redemptionId: string, payload: ReviewAmountMismatchRequest) {
    const response = await apiClient.post<ReviewAmountMismatchResponse>(
      `/staff/redemptions/${redemptionId}/review-amount-mismatch`,
      payload,
    );
    return response.data;
  },
  async getApprovedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<ApprovedRedemptionsResponse>("/staff/redemptions/approved", {
      params,
    });
    return response.data;
  },
  async getBurningRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<BurningRedemptionsResponse>("/staff/redemptions/burning", {
      params,
    });
    return response.data;
  },
  async getPayoutInitiatedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<PayoutInitiatedRedemptionsResponse>("/staff/redemptions/payout-initiated", {
      params,
    });
    return response.data;
  },
  async getRejectedRedemptions(params?: { limit?: number; offset?: number }) {
    const response = await apiClient.get<RejectedRedemptionsResponse>("/staff/redemptions/rejected", {
      params,
    });
    return response.data;
  },
};
