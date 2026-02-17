"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { redemptionsApi, type FailedRedemptionsResponse } from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";

export const failedRedemptionsQueryKeys = {
  all: ["failed-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...failedRedemptionsQueryKeys.all, "list", params] as const,
};

export function useFailedRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<FailedRedemptionsResponse>({
    queryKey: failedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getFailedRedemptions(params),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useRefundFailedRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => redemptionsApi.refundRedemption(redemptionId),
    onSuccess: (response) => {
      toast.success(response.message || "Tokens refunded");
      queryClient.invalidateQueries({ queryKey: failedRedemptionsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Refund failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useConfirmFailedRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notes?: string) =>
      redemptionsApi.confirmRedemption(redemptionId, {
        confirmed: true,
        notes: notes?.trim() ? notes.trim() : undefined,
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Redemption confirmed");
      queryClient.invalidateQueries({ queryKey: failedRedemptionsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Confirmation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
