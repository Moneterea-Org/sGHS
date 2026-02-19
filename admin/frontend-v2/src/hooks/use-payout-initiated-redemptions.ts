"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { redemptionsApi, type PayoutInitiatedRedemptionsResponse } from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";

export const payoutInitiatedRedemptionsQueryKeys = {
  all: ["payout-initiated-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...payoutInitiatedRedemptionsQueryKeys.all, "list", params] as const,
};

export function usePayoutInitiatedRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<PayoutInitiatedRedemptionsResponse>({
    queryKey: payoutInitiatedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getPayoutInitiatedRedemptions(params),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useCompletePayoutInitiatedRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { payoutReference: string; notes?: string }) =>
      redemptionsApi.completeRedemption(redemptionId, {
        payoutReference: payload.payoutReference,
        notes: payload.notes,
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Redemption completed successfully");
      queryClient.invalidateQueries({ queryKey: payoutInitiatedRedemptionsQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["completed-redemptions"] });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Completion failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
