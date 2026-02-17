"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { redemptionsApi, type PendingRedemptionsResponse } from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";

export const pendingRedemptionsQueryKeys = {
  all: ["pending-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...pendingRedemptionsQueryKeys.all, "list", params] as const,
};

export function usePendingRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<PendingRedemptionsResponse>({
    queryKey: pendingRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getPendingRedemptions(params),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function useConfirmPendingRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notes?: string) =>
      redemptionsApi.confirmRedemption(redemptionId, {
        confirmed: true,
        notes: notes?.trim() ? notes.trim() : undefined,
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Redemption confirmed");
      queryClient.invalidateQueries({ queryKey: pendingRedemptionsQueryKeys.all });
      // So burns page refetches and item appears as Burnt
      queryClient.invalidateQueries({ queryKey: ["burned-redemptions"] });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Confirmation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useRejectPendingRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notes?: string) =>
      redemptionsApi.confirmRedemption(redemptionId, {
        confirmed: false,
        notes: notes?.trim() ? notes.trim() : undefined,
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Redemption rejected");
      queryClient.invalidateQueries({ queryKey: pendingRedemptionsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Rejection failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
