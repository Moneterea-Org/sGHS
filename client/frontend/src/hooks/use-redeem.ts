import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import {
  redeemService,
  RedeemInitializeRequest,
  RedeemInitializeResponse,
  RedeemConfirmResponse,
  BurnAddressResponse,
  RedemptionStatusResponse,
} from "@/services/redeem.service";

interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

// Query keys
export const redeemQueryKeys = {
  all: ["redeem"] as const,
  burnAddresses: () => [...redeemQueryKeys.all, "burn-addresses"] as const,
  status: (redemptionId: string) => [...redeemQueryKeys.all, "status", redemptionId] as const,
};

// Get burn addresses
export function useBurnAddresses() {
  return useQuery<BurnAddressResponse[]>({
    queryKey: redeemQueryKeys.burnAddresses(),
    queryFn: () => redeemService.getBurnAddresses(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Initialize redemption mutation
export function useRedeemInitialize() {
  return useMutation<RedeemInitializeResponse, AxiosError<ApiErrorResponse>, RedeemInitializeRequest>({
    mutationFn: (data: RedeemInitializeRequest) => redeemService.initialize(data),
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to initialize redemption";
      toast.error(message);
    },
  });
}

// Confirm redemption mutation
export function useRedeemConfirm() {
  const queryClient = useQueryClient();

  return useMutation<RedeemConfirmResponse, AxiosError<ApiErrorResponse>, RedeemInitializeRequest>({
    mutationFn: (data: RedeemInitializeRequest) => redeemService.confirm(data),
    // Optimistic update: Update cache immediately before API response
    onMutate: async (newRedeem) => {
      // Cancel outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: ["balances"] });
      await queryClient.cancelQueries({ queryKey: ["user-stats"] });

      // Snapshot previous values for rollback
      const previousBalances = queryClient.getQueryData<any>(["balances", "user"]);
      const previousStats = queryClient.getQueryData<any>(["user-stats", "full"]);

      // Optimistically update balances (reduce token balance, increase fiat balance)
      if (previousBalances && newRedeem.amount) {
        const amount = parseFloat(newRedeem.amount);
        const optimisticBalances = {
          ...previousBalances,
          token: {
            ...previousBalances.token,
            balance: Math.max(0, (previousBalances.token?.balance || 0) - amount),
          },
          fiat: {
            ...previousBalances.fiat,
            available: (previousBalances.fiat?.available || 0) + amount,
          },
        };
        queryClient.setQueryData(["balances", "user"], optimisticBalances);
      }

      // Optimistically update stats
      if (previousStats && newRedeem.amount) {
        const amount = parseFloat(newRedeem.amount);
        const optimisticStats = {
          ...previousStats,
          token: {
            ...previousStats.token,
            currentBalance: Math.max(0, (previousStats.token?.currentBalance || 0) - amount),
          },
          fiat: {
            ...previousStats.fiat,
            currentBalance: (previousStats.fiat?.currentBalance || 0) + amount,
          },
        };
        queryClient.setQueryData(["user-stats", "full"], optimisticStats);
      }

      // Return context with previous values for rollback
      return { previousBalances, previousStats };
    },
    onSuccess: () => {
      // Invalidate relevant queries to refresh data (will use optimistic data if still fresh)
      queryClient.invalidateQueries({ queryKey: ["balances"] });
      queryClient.invalidateQueries({ queryKey: ["transaction-history"] });
      queryClient.invalidateQueries({ queryKey: ["user-stats"] });
      toast.success("Redemption confirmed successfully!");
    },
    onError: (error: AxiosError<ApiErrorResponse>, _newRedeem, context) => {
      // Rollback optimistic updates on error
      if (context?.previousBalances) {
        queryClient.setQueryData(["balances", "user"], context.previousBalances);
      }
      if (context?.previousStats) {
        queryClient.setQueryData(["user-stats", "full"], context.previousStats);
      }
      const message = error.response?.data?.message ?? "Failed to confirm redemption";
      toast.error(message);
    },
  });
}

// Get redemption status with polling
export function useRedemptionStatus(redemptionId: string, enabled: boolean = true) {
  return useQuery<RedemptionStatusResponse>({
    queryKey: redeemQueryKeys.status(redemptionId),
    queryFn: () => redeemService.getStatus(redemptionId),
    enabled: enabled && !!redemptionId,
    refetchInterval: (query) => {
      const data = query.state.data;
      // Poll if shouldPoll is true, otherwise stop polling
      return data?.shouldPoll ? (data.pollInterval || 10000) : false;
    },
    staleTime: 0, // Always consider stale to allow polling
  });
}

