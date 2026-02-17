"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  redemptionsApi,
  type CompleteRedemptionRequest,
  type BurnedRedemptionsResponse,
} from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";
import { burnedRedemptionsQueryKeys } from "./use-burned-redemptions";
import { completedRedemptionsQueryKeys } from "./use-completed-redemptions";

export function useCompleteRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CompleteRedemptionRequest) =>
      redemptionsApi.completeRedemption(redemptionId, payload),
    onSuccess: (response) => {
      toast.success(response.message || "Redemption completed successfully");

      // Get the exact query key used by the burned redemptions list
      const queryKey = burnedRedemptionsQueryKeys.list(undefined);

      // Optimistically remove the redemption from burned list immediately
      queryClient.setQueryData<BurnedRedemptionsResponse>(queryKey, (oldData) => {
        if (!oldData) return oldData;
        const newRedemptions = oldData.redemptions.filter((r) => r.id !== redemptionId);
        return {
          ...oldData,
          redemptions: newRedemptions,
          pagination: {
            ...oldData.pagination,
            total: Math.max(0, oldData.pagination.total - 1),
          },
        };
      });

      // Invalidate completed redemptions to refetch with the new item
      queryClient.invalidateQueries({ queryKey: completedRedemptionsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Completion failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

