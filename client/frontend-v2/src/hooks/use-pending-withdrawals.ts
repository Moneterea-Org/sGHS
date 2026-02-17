import { useQuery } from "@tanstack/react-query";
import {
  getPendingWithdrawals,
  getPendingWithdrawalById,
  type PendingWithdrawal,
} from "@/lib/api/withdrawals";

export const pendingWithdrawalsQueryKeys = {
  all: ["pending-withdrawals"] as const,
  lists: () => [...pendingWithdrawalsQueryKeys.all, "list"] as const,
  list: () => pendingWithdrawalsQueryKeys.lists(),
  detail: (id: string) => [...pendingWithdrawalsQueryKeys.all, "detail", id] as const,
};

export function usePendingWithdrawals(
  initialData?: PendingWithdrawal[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: pendingWithdrawalsQueryKeys.list(),
    queryFn: getPendingWithdrawals,
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function usePendingWithdrawalById(
  id: string | null,
  initialData?: PendingWithdrawal | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: pendingWithdrawalsQueryKeys.detail(id ?? ""),
    queryFn: () => (id ? getPendingWithdrawalById(id) : Promise.resolve(null)),
    enabled: !!id,
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
  });
}
