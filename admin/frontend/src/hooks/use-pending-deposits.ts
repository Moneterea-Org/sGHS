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
export function usePendingDeposits(initialData?: PendingDeposit[]) {
  return useQuery<PendingDeposit[]>({
    queryKey: pendingDepositsQueryKeys.list(),
    queryFn: () => pendingDepositsService.getAll(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds - shorter for real-time updates
    refetchInterval: 60 * 1000, // Refetch every minute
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

// Approve pending deposit
export function useApproveDeposit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto?: ApproveDepositDto }) =>
      pendingDepositsService.approve(id, dto),
    onSuccess: (_, variables) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PendingDeposit[]>(
        { queryKey: pendingDepositsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((deposit) => deposit.id !== variables.id);
        }
      );

      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.detail(variables.id) });
      toast.success("Deposit approved successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to approve deposit";
      toast.error(message);
    },
  });
}

// Reject pending deposit
export function useRejectDeposit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: RejectDepositDto }) =>
      pendingDepositsService.reject(id, dto),
    onSuccess: (_, variables) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PendingDeposit[]>(
        { queryKey: pendingDepositsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((deposit) => deposit.id !== variables.id);
        }
      );

      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.detail(variables.id) });
      toast.success("Deposit rejected successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to reject deposit";
      toast.error(message);
    },
  });
}

