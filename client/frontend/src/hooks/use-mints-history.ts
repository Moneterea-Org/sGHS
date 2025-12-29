import { useQuery } from "@tanstack/react-query";
import { transactionHistoryService } from "@/services/transaction-history.service";
import { TransactionHistoryResponse } from "@/types/transaction-history";

// Centralized query keys
const mintsHistoryQueryKeys = {
  all: ["mints-history"] as const,
  lists: () => [...mintsHistoryQueryKeys.all, "list"] as const,
  list: (limit?: number, offset?: number) =>
    [...mintsHistoryQueryKeys.lists(), limit, offset] as const,
};

// Get mints history
export function useMintsHistory(
  limit?: number,
  offset?: number,
  initialData?: TransactionHistoryResponse | null
) {
  return useQuery<TransactionHistoryResponse>({
    queryKey: mintsHistoryQueryKeys.list(limit, offset),
    queryFn: () => transactionHistoryService.getMintsHistory(limit, offset),
    initialData: initialData ?? undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

