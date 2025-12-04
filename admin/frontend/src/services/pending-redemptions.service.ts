import api from "@/lib/axios";
import { PendingRedemption, ConfirmRedemptionDto, RejectRedemptionDto, ConfirmRedemptionResponse } from "@/types/pending-redemptions";

// API response type
interface ApiRedemptionResponse {
  redemptions: PendingRedemption[];
  total: number;
  limit: number;
  offset: number;
}

export const pendingRedemptionsService = {
  // Get all pending redemptions
  getAll: async (limit?: number, offset?: number): Promise<PendingRedemption[]> => {
    const params = new URLSearchParams();
    if (limit !== undefined) params.append("limit", limit.toString());
    if (offset !== undefined) params.append("offset", offset.toString());
    
    const queryString = params.toString();
    const url = `/staff/redemptions/pending${queryString ? `?${queryString}` : ""}`;
    
    const { data } = await api.get<ApiRedemptionResponse>(url);
    return data.redemptions || [];
  },

  // Get single pending redemption
  getById: async (id: string): Promise<PendingRedemption> => {
    const { data } = await api.get(`/staff/redemptions/pending/${id}`);
    return data;
  },

  // Confirm (approve) a pending redemption - burns sGHS
  confirm: async (id: string, dto: ConfirmRedemptionDto): Promise<ConfirmRedemptionResponse> => {
    const { data } = await api.post<ConfirmRedemptionResponse>(`/staff/redemptions/${id}/confirm`, dto);
    return data;
  },

  // Reject a pending redemption
  reject: async (id: string, dto: RejectRedemptionDto): Promise<void> => {
    await api.post(`/staff/redemptions/${id}/reject`, dto);
  },
};

