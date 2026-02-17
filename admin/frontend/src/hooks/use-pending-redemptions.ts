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
// Dynamic data: pending redemptions change frequently, cache for 1 minute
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
    staleTime: 1 * 60 * 1000, // 1 minute - dynamic data
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes for real-time updates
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

// Confirm pending redemption (burns sGHS) with optimistic updates
export function useConfirmRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: ConfirmRedemptionDto }) =>
      pendingRedemptionsService.confirm(id, dto),
    // Optimistic update: immediately remove from list
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: pendingRedemptionsQueryKeys.lists(),
      });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<PendingRedemption[]>(
        pendingRedemptionsQueryKeys.lists()
      );

      // Optimistically update cache
      queryClient.setQueriesData<PendingRedemption[]>(
        { queryKey: pendingRedemptionsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((redemption) => redemption.id !== variables.id);
        }
      );

      // Return context for rollback
      return { previousData };
    },
    onSuccess: (response, variables) => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({
        queryKey: pendingRedemptionsQueryKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: pendingRedemptionsQueryKeys.detail(variables.id),
      });
      toast.success(
        response.message ||
          "Redemption confirmed and sGHS burned successfully"
      );
    },
    onError: (error: AxiosError<ApiErrorResponse>, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(
          pendingRedemptionsQueryKeys.lists(),
          context.previousData
        );
      }
      const message =
        error.response?.data.message ?? "Failed to confirm redemption";
      toast.error(message);
    },
  });
}

// Reject pending redemption with optimistic updates
export function useRejectRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: RejectRedemptionDto }) =>
      pendingRedemptionsService.reject(id, dto),
    // Optimistic update: immediately remove from list
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: pendingRedemptionsQueryKeys.lists(),
      });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<PendingRedemption[]>(
        pendingRedemptionsQueryKeys.lists()
      );

      // Optimistically update cache
      queryClient.setQueriesData<PendingRedemption[]>(
        { queryKey: pendingRedemptionsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((redemption) => redemption.id !== variables.id);
        }
      );

      // Return context for rollback
      return { previousData };
    },
    onSuccess: (_, variables) => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({
        queryKey: pendingRedemptionsQueryKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: pendingRedemptionsQueryKeys.detail(variables.id),
      });
      toast.success("Redemption rejected successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(
          pendingRedemptionsQueryKeys.lists(),
          context.previousData
        );
      }
      const message =
        error.response?.data.message ?? "Failed to reject redemption";
      toast.error(message);
    },
  });
}

