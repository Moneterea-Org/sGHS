"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { PendingPayout, CompletedPayout, PayoutsListResponse } from "@/lib/api/payouts";
import { payoutsApi } from "@/lib/api/payouts";
import { getMockPayoutsPending, getMockPayoutsCompleted } from "@/lib/api/payouts.mock";
import { ErrorHandler } from "@/lib/errors/handler";

const params = { limit: 20, offset: 0 };

export const payoutsQueryKeys = {
  all: ["payouts"] as const,
  pending: () => [...payoutsQueryKeys.all, "pending", params] as const,
  completed: () => [...payoutsQueryKeys.all, "completed", params] as const,
};

export function usePayoutsPending(
  initialData?: PayoutsListResponse<PendingPayout>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: payoutsQueryKeys.pending(),
    queryFn: () => getMockPayoutsPending(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function usePayoutsCompleted(
  initialData?: PayoutsListResponse<CompletedPayout>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: payoutsQueryKeys.completed(),
    queryFn: () => getMockPayoutsCompleted(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function useApprovePayout(payoutId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { approved: boolean; notes?: string }) =>
      payoutsApi.approvePayout(payoutId, body),
    onSuccess: () => {
      toast.success("Payout updated");
      queryClient.invalidateQueries({ queryKey: payoutsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Action failed", { description: ErrorHandler.getUserMessage(apiError) });
    },
  });
}

export function useMarkPayoutPaid(payoutId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { payoutReference?: string; paidAt?: string }) =>
      payoutsApi.markPaid(payoutId, body),
    onSuccess: () => {
      toast.success("Marked as paid");
      queryClient.invalidateQueries({ queryKey: payoutsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Action failed", { description: ErrorHandler.getUserMessage(apiError) });
    },
  });
}
