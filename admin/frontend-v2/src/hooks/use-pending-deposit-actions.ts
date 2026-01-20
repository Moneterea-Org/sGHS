"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { fiatTransactionsApi, type PendingDeposit } from "@/lib/api/fiat-transactions";
import { pendingDepositsQueryKeys } from "@/hooks/use-pending-deposits";
import { ErrorHandler } from "@/lib/errors/handler";

export function useConfirmPendingDeposit(depositId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => fiatTransactionsApi.confirmDeposit(depositId),
    onSuccess: (updatedDeposit) => {
      // Update cache: remove the deposit from the list after successful approval
      const allListQueries = queryClient.getQueryCache().findAll({ queryKey: pendingDepositsQueryKeys.all });
      for (const query of allListQueries) {
        queryClient.setQueryData(
          query.queryKey,
          (oldData: { deposits: PendingDeposit[]; pagination: { total: number } } | undefined) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              deposits: oldData.deposits.filter((deposit) => deposit.id !== updatedDeposit.id),
              pagination: {
                ...oldData.pagination,
                total: oldData.pagination.total - 1,
              },
            };
          }
        );
      }

      toast.success("Deposit approved");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Approval failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useRejectPendingDeposit(depositId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => fiatTransactionsApi.rejectDeposit(depositId),
    onSuccess: (updatedDeposit) => {
      // Update cache: remove the deposit from the list after successful rejection
      const allListQueries = queryClient.getQueryCache().findAll({ queryKey: pendingDepositsQueryKeys.all });
      for (const query of allListQueries) {
        queryClient.setQueryData(
          query.queryKey,
          (oldData: { deposits: PendingDeposit[]; pagination: { total: number } } | undefined) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              deposits: oldData.deposits.filter((deposit) => deposit.id !== updatedDeposit.id),
              pagination: {
                ...oldData.pagination,
                total: oldData.pagination.total - 1,
              },
            };
          }
        );
      }

      toast.success("Deposit rejected");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Rejection failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.all, refetchType: "all" });
    },
  });
}
