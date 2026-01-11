import { useQuery } from "@tanstack/react-query";
import { transactionHistoryService } from "@/services/transaction-history.service";
import { TransactionHistoryResponse, TransactionHistoryWithFiatAccount } from "@/types/transaction-history";

// Centralized query keys
const transactionHistoryQueryKeys = {
  all: ["transaction-history"] as const,
  lists: () => [...transactionHistoryQueryKeys.all, "list"] as const,
  list: (limit?: number, offset?: number) =>
    [...transactionHistoryQueryKeys.lists(), limit, offset] as const,
};

// Get transaction history (dynamic data - updates frequently)
export function useTransactionHistory(
  limit?: number,
  offset?: number,
  initialData?: TransactionHistoryResponse | TransactionHistoryWithFiatAccount | null
) {
  return useQuery<TransactionHistoryResponse | TransactionHistoryWithFiatAccount>({
    queryKey: transactionHistoryQueryKeys.list(limit, offset),
    queryFn: () => transactionHistoryService.getTransactionHistory(limit, offset),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 1, // 1 minute - dynamic data
    gcTime: 1000 * 60 * 30, // 30 minutes - keep in cache
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

