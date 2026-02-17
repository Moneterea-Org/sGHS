import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { mintService, MintRequest } from "@/services/mint.service";
import type { UserBalances } from "@/services/balances.service";
import type { ApiStatsResponse } from "@/services/user-stats.service";

interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export function useMint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MintRequest) => mintService.mint(data),
    // Optimistic update: Update cache immediately before API response
    onMutate: async (newMint) => {
      // Cancel outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: ["balances"] });
      await queryClient.cancelQueries({ queryKey: ["user-stats"] });

      // Snapshot previous values for rollback
      const previousBalances = queryClient.getQueryData<UserBalances>(["balances", "user"]);
      const previousStats = queryClient.getQueryData<ApiStatsResponse>(["user-stats", "full"]);

      // Optimistically update balances
      if (previousBalances) {
        const optimisticBalances: UserBalances = {
          ...previousBalances,
          token: {
            ...previousBalances.token,
            balance: (previousBalances.token?.balance || 0) + parseFloat(newMint.amount),
          },
        };
        queryClient.setQueryData(["balances", "user"], optimisticBalances);
      }

      // Optimistically update stats
      if (previousStats) {
        const optimisticStats: ApiStatsResponse = {
          ...previousStats,
          token: {
            ...previousStats.token,
            currentBalance: (previousStats.token?.currentBalance || 0) + parseFloat(newMint.amount),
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
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      toast.success("Tokens minted successfully!");
    },
    onError: (error: AxiosError<ApiErrorResponse>, _newMint, context) => {
      // Rollback optimistic updates on error
      if (context?.previousBalances) {
        queryClient.setQueryData(["balances", "user"], context.previousBalances);
      }
      if (context?.previousStats) {
        queryClient.setQueryData(["user-stats", "full"], context.previousStats);
      }
      const message = error.response?.data.message ?? "Failed to mint tokens";
      toast.error(message);
    },
  });
}

