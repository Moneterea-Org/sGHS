"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { redemptionsApi, type AmountMismatchRedemptionsResponse } from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";

export const amountMismatchRedemptionsQueryKeys = {
  all: ["amount-mismatch-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...amountMismatchRedemptionsQueryKeys.all, "list", params] as const,
};

export function useAmountMismatchRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<AmountMismatchRedemptionsResponse>({
    queryKey: amountMismatchRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getAmountMismatchRedemptions(params),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useReviewAmountMismatch(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { action: 'ACCEPT' | 'REJECT' | 'REFUND'; notes?: string }) =>
      redemptionsApi.reviewAmountMismatch(redemptionId, payload),
    onSuccess: (response) => {
      toast.success(response.message || "Amount mismatch reviewed successfully");
      queryClient.invalidateQueries({ queryKey: amountMismatchRedemptionsQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["pending-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["approved-redemptions"] });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Review failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
