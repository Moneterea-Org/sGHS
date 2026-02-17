import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { redeemFeesService } from "@/services/redeem-fees.service";
import {
  CreateRedeemFeeRequest,
  CreateRedeemFeeResponse,
  RedeemFee,
  ApiErrorResponse,
} from "@/types/redeem-fees";

// Query keys
export const redeemFeesQueryKeys = {
  all: ["redeem-fees"] as const,
  fees: () => [...redeemFeesQueryKeys.all, "list"] as const,
  active: () => [...redeemFeesQueryKeys.all, "active"] as const,
};

// Get all redeem fees
export function useRedeemFees(initialData?: RedeemFee[]) {
  return useQuery<RedeemFee[]>({
    queryKey: redeemFeesQueryKeys.fees(),
    queryFn: () => redeemFeesService.getFees(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}

// Get active redeem fee
export function useActiveRedeemFee() {
  return useQuery<RedeemFee | null>({
    queryKey: redeemFeesQueryKeys.active(),
    queryFn: () => redeemFeesService.getActiveFee(),
    staleTime: 30 * 1000, // 30 seconds
  });
}

// Create redeem fee mutation
export function useCreateRedeemFee() {
  const queryClient = useQueryClient();

  return useMutation<
    CreateRedeemFeeResponse,
    AxiosError<ApiErrorResponse>,
    CreateRedeemFeeRequest
  >({
    mutationFn: (request: CreateRedeemFeeRequest) => redeemFeesService.createFee(request),
    onSuccess: () => {
      // Invalidate fees queries to refetch the list
      queryClient.invalidateQueries({ queryKey: redeemFeesQueryKeys.all });
      toast.success("Redeem fee created successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to create redeem fee";
      toast.error(message);
    },
  });
}

