import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { tierLimitsService } from "@/services/tier-limits.service";
import {
  TierLevel,
  TierDetails,
  UpdateTierLimitsRequest,
  UpdateTierLimitsResponse,
  ApiErrorResponse,
} from "@/types/tier-limits";

// Centralized query keys
const tierLimitsQueryKeys = {
  all: ["tier-limits"] as const,
  tier: (tier: TierLevel) => [...tierLimitsQueryKeys.all, tier] as const,
};

// Get tier details
// Static data: tier limits rarely change, cache for 10 minutes, no auto-refetch
export function useTierDetails(
  tier: TierLevel,
  enabled: boolean = true,
  initialData?: TierDetails
) {
  return useQuery<TierDetails, AxiosError<ApiErrorResponse>>({
    queryKey: tierLimitsQueryKeys.tier(tier),
    queryFn: () => tierLimitsService.getTierDetails(tier),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    enabled: enabled && !!tier,
    staleTime: 10 * 60 * 1000, // 10 minutes - static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus for static data
  });
}

// Update tier limits mutation
export function useUpdateTierLimits() {
  const queryClient = useQueryClient();

  return useMutation<
    UpdateTierLimitsResponse,
    AxiosError<ApiErrorResponse>,
    { tier: TierLevel; request: UpdateTierLimitsRequest }
  >({
    mutationFn: ({ tier, request }) =>
      tierLimitsService.updateTierLimits(tier, request),
    onSuccess: (data, { tier }) => {
      queryClient.invalidateQueries({ queryKey: tierLimitsQueryKeys.tier(tier) });
      queryClient.invalidateQueries({ queryKey: tierLimitsQueryKeys.all });
      toast.success(data.message || "Tier limits updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to update tier limits";
      toast.error(message);
    },
  });
}

