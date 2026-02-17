import api from "@/lib/axios";
import { PendingRedemption } from "@/types/pending-redemptions";

// API response type
interface ApiRedemptionResponse {
  redemptions: PendingRedemption[];
  total: number;
  limit: number;
  offset: number;
}

export interface FailedRedemption extends PendingRedemption {
  failureReason?: string;
  failedAt?: string;
  metadata?: {
    tokensRefunded?: boolean;
    burnError?: string;
    refundTransactionError?: string;
  };
}

export interface RefundRedemptionResponse {
  success: boolean;
  message: string;
  redeemId: string;
  amount: number;
  chainId: string;
}

export interface ConfirmFailedRedemptionDto {
  confirmed: boolean;
  notes?: string;
}

export interface ConfirmFailedRedemptionResponse {
  success: boolean;
  message: string;
  redeemId: string;
  burnTxHash?: string;
  blockNumber?: number;
}

export const failedRedemptionsService = {
  // Get all failed redemptions (FAILED status)
  getAll: async (limit?: number, offset?: number): Promise<FailedRedemption[]> => {
    const params = new URLSearchParams();
    if (limit !== undefined) params.append("limit", limit.toString());
    if (offset !== undefined) params.append("offset", offset.toString());

    const queryString = params.toString();
    const url = `/staff/redemptions/failed${queryString ? `?${queryString}` : ""}`;

    const { data } = await api.get<ApiRedemptionResponse>(url);
    return (data.redemptions || []) as FailedRedemption[];
  },

  // Get single failed redemption
  getById: async (id: string): Promise<FailedRedemption> => {
    const { data } = await api.get(`/staff/redemptions/${id}`);
    return data as FailedRedemption;
  },

  // Refund tokens for a failed redemption
  refund: async (id: string): Promise<RefundRedemptionResponse> => {
    const { data } = await api.post<RefundRedemptionResponse>(`/staff/redemptions/${id}/refund`);
    return data;
  },

  // Confirm/retry a failed redemption (burns sGHS)
  confirm: async (id: string, dto: ConfirmFailedRedemptionDto): Promise<ConfirmFailedRedemptionResponse> => {
    const { data } = await api.post<ConfirmFailedRedemptionResponse>(`/staff/redemptions/${id}/confirm`, dto);
    return data;
  },
};

