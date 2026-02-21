// lib/api/redeems.ts
import { apiClient } from "./client";
import { z } from "zod";

export interface InitializeRedeemRequest {
  chainId: string;
  cryptoAmount: number;
  walletId: string;
  fiatAccountId: string;
}

export interface RedeemPreview {
  cryptoAmount: number;
  processingFee: number;
  fiatAmount: number;
  exchangeRate: number;
  currency: string;
}

export interface RedeemDetails {
  fromWallet: {
    address: string;
    label: string;
  };
  toAccount: {
    type: "BANK" | "MOMO";
    provider: string;
    accountNumber: string;
    accountName: string;
  };
  chain: {
    chainId: string;
    name: string;
  };
}

export interface RedeemFees {
  processingFee: number;
  processingFeeRate: string;
  estimatedGasFee: string;
}

export interface RedeemTimeline {
  step1: string;
  step2: string;
  step3: string;
  totalTime: string;
}

export interface InitializeRedeemResponse {
  preview: RedeemPreview;
  details: RedeemDetails;
  fees: RedeemFees;
  timeline: RedeemTimeline;
  message: string;
}

export interface ConfirmRedeemRequest {
  chainId: string;
  cryptoAmount: number;
  walletId: string;
  fiatAccountId: string;
}

export interface BurnAddress {
  address: string;
  chainId: string;
  chainName: string;
  network: string;
  blockExplorerUrl?: string | null;
  isUnique?: boolean;
}

export interface AmountToSend {
  amount: number;
  currency: string;
  displayAmount: string;
}

export interface YouWillReceive {
  amount: number;
  currency: string;
  displayAmount: string;
  account: {
    provider: string;
    accountNumber: string;
    accountName: string;
  };
}

export interface ConfirmRedeemResponse {
  redemptionId: string;
  status: string;
  burnAddress: BurnAddress;
  amountToSend: AmountToSend;
  youWillReceive: YouWillReceive;
  instructions: string[];
  warnings: string[];
  fees: RedeemFees;
  blockExplorer: string;
  expiresAt: string;
}

export type RedemptionStatus =
   | "AWAITING_SGHS"
   | "SGHS_RECEIVED"
   | "APPROVED"
   | "BURNING"
   | "BURNED"
   | "PAYOUT_INITIATED"
   | "COMPLETED"
   | "FAILED"
   | "REJECTED"
   | "CANCELLED";

export interface Redemption {
  id: string;
  cryptoAmount: number | string;
  fiatAmount?: number;
  status: RedemptionStatus;
  payoutReference?: string;
  description?: string;
  fiatAccount?: {
    accountName: string;
    provider: string;
    type: "BANK" | "MOMO";
  };
  createdAt: string;
  receivedAt?: string;
  completedAt?: string;
  burnedAt?: string;
}

export interface RedemptionsResponse {
  redemptions: Redemption[];
  total: number;
}

export interface GetRedemptionsParams {
  status?: RedemptionStatus;
}

export const redemptionSchema = z.object({
  id: z.string(),
  cryptoAmount: z.union([z.number(), z.string()]),
  fiatAmount: z.number().optional(),
  status: z.enum(["AWAITING_SGHS", "SGHS_RECEIVED", "APPROVED", "BURNING", "BURNED", "PAYOUT_INITIATED", "COMPLETED", "FAILED", "REJECTED", "CANCELLED"]),
  payoutReference: z.string().optional(),
  description: z.string().optional(),
  fiatAccount: z.object({
    accountName: z.string(),
    provider: z.string(),
    type: z.enum(["BANK", "MOMO"]),
  }).optional(),
  createdAt: z.string(),
  receivedAt: z.string().optional(),
  completedAt: z.string().optional(),
  burnedAt: z.string().optional(),
});

export const redeemsApi = {
  /**
   * Initialize redemption (get preview)
   */
  async initialize(data: InitializeRedeemRequest): Promise<InitializeRedeemResponse> {
    const response = await apiClient.post<InitializeRedeemResponse>("/transactions/redeem/initialize", data);
    return response.data;
  },

  /**
   * Confirm redemption (get burn address)
   */
  async confirm(data: ConfirmRedeemRequest): Promise<ConfirmRedeemResponse> {
    const response = await apiClient.post<ConfirmRedeemResponse>("/transactions/redeem/confirm", data);
    return response.data;
  },

  /**
   * Get redemption status with burn address
   */
  async getStatus(redemptionId: string): Promise<RedemptionStatusResponse> {
    const response = await apiClient.get<RedemptionStatusResponse>(`/transactions/redeem/redemptions/${redemptionId}/status`);
    return response.data;
  },

  /**
   * Get redemption history
   */
  async getAll(params?: GetRedemptionsParams): Promise<Redemption[]> {
    const response = await apiClient.get<RedemptionsResponse>("/transactions/redeem/redemptions", { params });
    return response.data.redemptions;
  },

  /**
   * Verify redemption transaction hash
   */
  async verifyTransaction(redemptionId: string, txHash: string): Promise<{ message: string; verified: boolean }> {
    const response = await apiClient.post(`/transactions/redeem/redemptions/${redemptionId}/verify-transaction`, {
      txHash,
    });
    return response.data;
  },
};

export interface RedemptionStatusResponse {
  redemptionId: string;
  status: RedemptionStatus;
  statusDetails: {
    step: number;
    message: string;
    progress: number;
    icon: string;
    canCancel: boolean;
  };
  amounts: {
    cryptoAmount: number;
    fiatAmount: number;
    processingFee: number;
    currency: string;
  };
  burnAddress: {
    address: string;
    chainId: string;
  } | null;
  transactions: {
    userTxHash: string | null;
    burnTxHash: string | null;
    userBlockNumber: number | null;
    burnBlockNumber: number | null;
  };
  timeline: {
    initiated: string;
    userConfirmed: string | null;
    tokensReceived: string | null;
    approved: string | null;
    burned: string | null;
    completed: string | null;
    failed: string | null;
  };
  wallet: {
    address: string;
    label: string;
  } | null;
  fiatAccount: {
    type: string;
    provider: string;
    accountNumber: string;
    accountName: string;
  } | null;
  payout: {
    amount: number;
    currency: string;
    reference: string;
    date: string;
  } | null;
  shouldPoll: boolean;
  pollInterval: number;
  nextAction: string;
}

