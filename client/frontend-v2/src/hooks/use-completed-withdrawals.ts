import { useQuery } from "@tanstack/react-query";
import {
  getCompletedWithdrawals,
  getCompletedWithdrawalById,
  type CompletedWithdrawal,
} from "@/lib/api/withdrawals";

export const completedWithdrawalsQueryKeys = {
  all: ["completed-withdrawals"] as const,
  lists: () => [...completedWithdrawalsQueryKeys.all, "list"] as const,
  list: () => completedWithdrawalsQueryKeys.lists(),
  detail: (id: string) => [...completedWithdrawalsQueryKeys.all, "detail", id] as const,
};

export function useCompletedWithdrawals(
  initialData?: CompletedWithdrawal[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: completedWithdrawalsQueryKeys.list(),
    queryFn: getCompletedWithdrawals,
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useCompletedWithdrawalById(
  id: string | null,
  initialData?: CompletedWithdrawal | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: completedWithdrawalsQueryKeys.detail(id ?? ""),
    queryFn: () => (id ? getCompletedWithdrawalById(id) : Promise.resolve(null)),
    enabled: !!id,
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
  });
}
