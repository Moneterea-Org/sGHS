import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { pendingDepositsService } from "@/services/pending-deposits.service";
import { PendingDeposit, ApproveDepositDto, RejectDepositDto, ApiErrorResponse } from "@/types/pending-deposits";

// Centralized query keys
const pendingDepositsQueryKeys = {
  all: ["pending-deposits"] as const,
  lists: () => [...pendingDepositsQueryKeys.all, "list"] as const,
  list: () => [...pendingDepositsQueryKeys.lists()] as const,
  details: () => [...pendingDepositsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...pendingDepositsQueryKeys.details(), id] as const,
};

// Get all pending deposits
// Dynamic data: pending deposits change frequently, cache for 1 minute
export function usePendingDeposits(initialData?: PendingDeposit[]) {
  return useQuery<PendingDeposit[]>({
    queryKey: pendingDepositsQueryKeys.list(),
    queryFn: () => pendingDepositsService.getAll(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 1 * 60 * 1000, // 1 minute - dynamic data
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes for real-time updates
  });
}

// Get single pending deposit
export function usePendingDepositById(id: string) {
  return useQuery<PendingDeposit>({
    queryKey: pendingDepositsQueryKeys.detail(id),
    queryFn: () => pendingDepositsService.getById(id),
    enabled: !!id,
  });
}

// Approve pending deposit with optimistic updates
export function useApproveDeposit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto?: ApproveDepositDto }) =>
      pendingDepositsService.approve(id, dto),
    // Optimistic update: immediately remove from list
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: pendingDepositsQueryKeys.lists(),
      });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<PendingDeposit[]>(
        pendingDepositsQueryKeys.lists()
      );

      // Optimistically update cache
      queryClient.setQueriesData<PendingDeposit[]>(
        { queryKey: pendingDepositsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((deposit) => deposit.id !== variables.id);
        }
      );

      // Return context for rollback
      return { previousData };
    },
    onSuccess: (_, variables) => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({
        queryKey: pendingDepositsQueryKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: pendingDepositsQueryKeys.detail(variables.id),
      });
      toast.success("Deposit approved successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(
          pendingDepositsQueryKeys.lists(),
          context.previousData
        );
      }
      const message =
        error.response?.data.message ?? "Failed to approve deposit";
      toast.error(message);
    },
  });
}

// Reject pending deposit with optimistic updates
export function useRejectDeposit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: RejectDepositDto }) =>
      pendingDepositsService.reject(id, dto),
    // Optimistic update: immediately remove from list
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: pendingDepositsQueryKeys.lists(),
      });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<PendingDeposit[]>(
        pendingDepositsQueryKeys.lists()
      );

      // Optimistically update cache
      queryClient.setQueriesData<PendingDeposit[]>(
        { queryKey: pendingDepositsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((deposit) => deposit.id !== variables.id);
        }
      );

      // Return context for rollback
      return { previousData };
    },
    onSuccess: (_, variables) => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({
        queryKey: pendingDepositsQueryKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: pendingDepositsQueryKeys.detail(variables.id),
      });
      toast.success("Deposit rejected successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(
          pendingDepositsQueryKeys.lists(),
          context.previousData
        );
      }
      const message =
        error.response?.data.message ?? "Failed to reject deposit";
      toast.error(message);
    },
  });
}

