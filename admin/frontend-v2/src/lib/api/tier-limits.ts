import { apiClient } from "./client";

export type KycTier = "TIER_1" | "TIER_2" | "TIER_3" | "TIER_4" | "TIER_5" | "TIER_6" | "TIER_7" | "TIER_8" | "TIER_9" | "TIER_10";

export interface TierLimit {
  id: string;
  tier: KycTier;
  minimumDeposit: number | string;
  singleMint: number | string;
  dailyMint: number | string;
  monthlyMint: number | string;
  singleRedemption: number | string;
  dailyRedemption: number | string;
  monthlyRedemption: number | string;
  isActive?: boolean;
}

export interface UpdateTierLimitRequest {
  minimumDeposit?: number;
  singleMint?: number;
  dailyMint?: number;
  monthlyMint?: number;
  singleRedemption?: number;
  dailyRedemption?: number;
  monthlyRedemption?: number;
  isActive?: boolean;
}

export const tierLimitsApi = {
  async getAll(): Promise<TierLimit[]> {
    const response = await apiClient.get<TierLimit[]>("/limits/tiers");
    return response.data;
  },

  async getByTier(tier: KycTier): Promise<TierLimit> {
    const response = await apiClient.get<TierLimit>(`/limits/tiers/${tier}`);
    return response.data;
  },

  async updateTier(tier: KycTier, data: UpdateTierLimitRequest): Promise<TierLimit> {
    const response = await apiClient.put<TierLimit>(`/limits/tiers/${tier}`, data);
    return response.data;
  },
};

