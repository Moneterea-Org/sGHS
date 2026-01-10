import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { pendingRedemptionsService } from "@/services/pending-redemptions.service";
import { PendingRedemption, ConfirmRedemptionDto, RejectRedemptionDto, ApiErrorResponse } from "@/types/pending-redemptions";

// Centralized query keys
export const pendingRedemptionsQueryKeys = {
  all: ["pending-redemptions"] as const,
  lists: () => [...pendingRedemptionsQueryKeys.all, "list"] as const,
  list: (limit?: number, offset?: number) => [...pendingRedemptionsQueryKeys.lists(), limit, offset] as const,
  details: () => [...pendingRedemptionsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...pendingRedemptionsQueryKeys.details(), id] as const,
};

// Get all pending redemptions
export function usePendingRedemptions(
  limit?: number,
  offset?: number,
  initialData?: PendingRedemption[]
) {
  return useQuery<PendingRedemption[]>({
    queryKey: pendingRedemptionsQueryKeys.list(limit, offset),
    queryFn: () => pendingRedemptionsService.getAll(limit, offset),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds - shorter for real-time updates
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Get single pending redemption
export function usePendingRedemptionById(id: string) {
  return useQuery<PendingRedemption>({
    queryKey: pendingRedemptionsQueryKeys.detail(id),
    queryFn: () => pendingRedemptionsService.getById(id),
    enabled: !!id,
  });
}

// Confirm pending redemption (burns sGHS)
export function useConfirmRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: ConfirmRedemptionDto }) =>
      pendingRedemptionsService.confirm(id, dto),
    onSuccess: (response, variables) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PendingRedemption[]>(
        { queryKey: pendingRedemptionsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((redemption) => redemption.id !== variables.id);
        }
      );

      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: pendingRedemptionsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: pendingRedemptionsQueryKeys.detail(variables.id) });
      toast.success(response.message || "Redemption confirmed and sGHS burned successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to confirm redemption";
      toast.error(message);
    },
  });
}

// Reject pending redemption
export function useRejectRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: RejectRedemptionDto }) =>
      pendingRedemptionsService.reject(id, dto),
    onSuccess: (_, variables) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PendingRedemption[]>(
        { queryKey: pendingRedemptionsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((redemption) => redemption.id !== variables.id);
        }
      );

      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: pendingRedemptionsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: pendingRedemptionsQueryKeys.detail(variables.id) });
      toast.success("Redemption rejected successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to reject redemption";
      toast.error(message);
    },
  });
}

