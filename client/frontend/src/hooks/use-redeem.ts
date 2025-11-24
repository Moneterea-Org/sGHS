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
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["balances"] });
      queryClient.invalidateQueries({ queryKey: ["transaction-history"] });
      queryClient.invalidateQueries({ queryKey: ["user-stats"] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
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

