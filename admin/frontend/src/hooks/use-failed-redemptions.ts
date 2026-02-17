import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import {
  failedRedemptionsService,
  FailedRedemption,
  RefundRedemptionResponse,
  ConfirmFailedRedemptionDto,
  ConfirmFailedRedemptionResponse
} from "@/services/failed-redemptions.service";

// Centralized query keys
export const failedRedemptionsQueryKeys = {
  all: ["failed-redemptions"] as const,
  lists: () => [...failedRedemptionsQueryKeys.all, "list"] as const,
  list: (limit?: number, offset?: number) => [...failedRedemptionsQueryKeys.lists(), limit, offset] as const,
  details: () => [...failedRedemptionsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...failedRedemptionsQueryKeys.details(), id] as const,
};

// Get all failed redemptions
export function useFailedRedemptions(
  limit?: number,
  offset?: number,
  initialData?: FailedRedemption[]
) {
  return useQuery<FailedRedemption[]>({
    queryKey: failedRedemptionsQueryKeys.list(limit, offset),
    queryFn: () => failedRedemptionsService.getAll(limit, offset),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Get single failed redemption
export function useFailedRedemptionById(id: string) {
  return useQuery<FailedRedemption>({
    queryKey: failedRedemptionsQueryKeys.detail(id),
    queryFn: () => failedRedemptionsService.getById(id),
    enabled: !!id,
  });
}

// Refund failed redemption
export function useRefundFailedRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => failedRedemptionsService.refund(id),
    onSuccess: (response: RefundRedemptionResponse, id: string) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<FailedRedemption[]>(
        { queryKey: failedRedemptionsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.map((redemption) =>
            redemption.id === id
              ? {
                  ...redemption,
                  metadata: {
                    ...redemption.metadata,
                    tokensRefunded: true,
                  },
                }
              : redemption
          );
        }
      );

      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: failedRedemptionsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: failedRedemptionsQueryKeys.detail(id) });
      toast.success(response.message || "Tokens refunded successfully");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message = error.response?.data?.message ?? "Failed to refund tokens";
      toast.error(message);
    },
  });
}

// Confirm/retry failed redemption (burns sGHS)
export function useConfirmFailedRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: ConfirmFailedRedemptionDto }) =>
      failedRedemptionsService.confirm(id, dto),
    // Optimistic update: immediately remove from failed list
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: failedRedemptionsQueryKeys.lists(),
      });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<FailedRedemption[]>(
        failedRedemptionsQueryKeys.lists()
      );

      // Optimistically update cache - remove from failed list
      queryClient.setQueriesData<FailedRedemption[]>(
        { queryKey: failedRedemptionsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((redemption) => redemption.id !== variables.id);
        }
      );

      // Return context for rollback
      return { previousData };
    },
    onSuccess: (response: ConfirmFailedRedemptionResponse, variables) => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({
        queryKey: failedRedemptionsQueryKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: failedRedemptionsQueryKeys.detail(variables.id),
      });
      toast.success(
        response.message ||
          "Failed redemption confirmed and sGHS burned successfully"
      );
    },
    onError: (error: AxiosError<{ message?: string }>, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(
          failedRedemptionsQueryKeys.lists(),
          context.previousData
        );
      }
      const message =
        error.response?.data?.message ?? "Failed to confirm redemption";
      toast.error(message);
    },
  });
}

