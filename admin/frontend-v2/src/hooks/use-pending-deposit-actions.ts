"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { fiatTransactionsApi } from "@/lib/api/fiat-transactions";
import { pendingDepositsQueryKeys } from "@/hooks/use-pending-deposits";
import { ErrorHandler } from "@/lib/errors/handler";

export function useConfirmPendingDeposit(depositId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => fiatTransactionsApi.confirmDeposit(depositId),
    onSuccess: () => {
      toast.success("Deposit approved");
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Approval failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useRejectPendingDeposit(depositId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => fiatTransactionsApi.rejectDeposit(depositId),
    onSuccess: () => {
      toast.success("Deposit rejected");
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Rejection failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
