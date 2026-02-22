"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  PendingWithdrawal,
  CompletedWithdrawal,
  WithdrawalsListResponse,
} from "@/lib/api/withdrawals";
import { withdrawalsApi } from "@/lib/api/withdrawals";
import { getMockWithdrawalsPending, getMockWithdrawalsCompleted } from "@/lib/api/withdrawals.mock";
import { ErrorHandler } from "@/lib/errors/handler";

const params = { limit: 20, offset: 0 };

export const withdrawalsQueryKeys = {
  all: ["withdrawals"] as const,
  pending: () => [...withdrawalsQueryKeys.all, "pending", params] as const,
  completed: () => [...withdrawalsQueryKeys.all, "completed", params] as const,
};

export function useWithdrawalsPending(
  initialData?: WithdrawalsListResponse<PendingWithdrawal>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: withdrawalsQueryKeys.pending(),
    queryFn: () => getMockWithdrawalsPending(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function useWithdrawalsCompleted(
  initialData?: WithdrawalsListResponse<CompletedWithdrawal>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: withdrawalsQueryKeys.completed(),
    queryFn: () => getMockWithdrawalsCompleted(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function useApproveWithdrawal(withdrawalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { approved: boolean; notes?: string }) =>
      withdrawalsApi.approveWithdrawal(withdrawalId, body),
    onSuccess: () => {
      toast.success("Withdrawal updated");
      queryClient.invalidateQueries({ queryKey: withdrawalsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Action failed", { description: ErrorHandler.getUserMessage(apiError) });
    },
  });
}
