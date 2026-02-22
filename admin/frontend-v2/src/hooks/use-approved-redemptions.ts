"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { redemptionsApi, type ApprovedRedemptionsResponse } from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";

export const approvedRedemptionsQueryKeys = {
  all: ["approved-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...approvedRedemptionsQueryKeys.all, "list", params] as const,
};

export function useApprovedRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<ApprovedRedemptionsResponse>({
    queryKey: approvedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getApprovedRedemptions(params),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useBurnApprovedRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      redemptionsApi.confirmRedemption(redemptionId, {
        confirmed: true,
        notes: "Burning tokens",
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Tokens burned successfully");
      queryClient.invalidateQueries({ queryKey: approvedRedemptionsQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["burning-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["burned-redemptions"] });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Burn failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
