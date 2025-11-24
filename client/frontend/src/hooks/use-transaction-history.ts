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

// Get transaction history
export function useTransactionHistory(
  limit?: number,
  offset?: number,
  initialData?: TransactionHistoryResponse | TransactionHistoryWithFiatAccount | null
) {
  return useQuery<TransactionHistoryResponse | TransactionHistoryWithFiatAccount>({
    queryKey: transactionHistoryQueryKeys.list(limit, offset),
    queryFn: () => transactionHistoryService.getTransactionHistory(limit, offset),
    initialData: initialData ?? undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

