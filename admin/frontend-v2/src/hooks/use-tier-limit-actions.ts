"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { tierLimitsApi, type UpdateTierLimitRequest, type KycTier, type TierLimit } from "@/lib/api/tier-limits";
import { ErrorHandler } from "@/lib/errors/handler";
import { tierLimitsQueryKeys } from "./use-tier-limits";

export function useUpdateTierLimit(tier: KycTier) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateTierLimitRequest) => tierLimitsApi.updateTier(tier, data),
    onSuccess: (updatedTierLimit) => {
      // Update the specific tier in the list cache
      queryClient.setQueryData<TierLimit[]>(tierLimitsQueryKeys.list(), (current) => {
        const existing = Array.isArray(current) ? current : [];
        return existing.map((limit) => (limit.tier === tier ? updatedTierLimit : limit));
      });

      // Update the individual tier cache
      queryClient.setQueryData<TierLimit>(tierLimitsQueryKeys.detail(tier), updatedTierLimit);

      toast.success(`Tier ${tier} limits updated successfully`);
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to update tier limits", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tierLimitsQueryKeys.all, refetchType: "all" });
    },
  });
}

