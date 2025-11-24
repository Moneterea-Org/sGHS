import api from "@/lib/axios";
import {
  TierLevel,
  TierDetails,
  TierLimits,
  UpdateTierLimitsRequest,
  UpdateTierLimitsResponse,
} from "@/types/tier-limits";

export const tierLimitsService = {
  // Get tier details
  getTierDetails: async (tier: TierLevel): Promise<TierDetails> => {
    const { data } = await api.get<TierLimits>(`/limits/tiers/${tier}`);
    return data as TierDetails;
  },

  // Update tier limits
  updateTierLimits: async (
    tier: TierLevel,
    request: UpdateTierLimitsRequest
  ): Promise<UpdateTierLimitsResponse> => {
    const { data } = await api.put<UpdateTierLimitsResponse>(
      `/limits/tiers/${tier}`,
      request
    );
    return data;
  },
};

