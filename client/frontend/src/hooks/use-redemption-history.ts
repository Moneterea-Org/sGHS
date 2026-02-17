import { useQuery } from "@tanstack/react-query";
import { transactionHistoryService } from "@/services/transaction-history.service";
import { TransactionHistoryResponse } from "@/types/transaction-history";

// Centralized query keys
const redemptionHistoryQueryKeys = {
  all: ["redemption-history"] as const,
  lists: () => [...redemptionHistoryQueryKeys.all, "list"] as const,
  list: (limit?: number, offset?: number) =>
    [...redemptionHistoryQueryKeys.lists(), limit, offset] as const,
};

// Get redemption history
export function useRedemptionHistory(
  limit?: number,
  offset?: number,
  initialData?: TransactionHistoryResponse | null
) {
  return useQuery<TransactionHistoryResponse>({
    queryKey: redemptionHistoryQueryKeys.list(limit, offset),
    queryFn: () => transactionHistoryService.getRedemptionHistory(limit, offset),
    initialData: initialData ?? undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

