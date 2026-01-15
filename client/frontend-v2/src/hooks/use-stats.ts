// hooks/use-stats.ts
import { useQuery } from "@tanstack/react-query";
import { statsApi, type TransactionStatsResponse } from "@/lib/api/stats";

export const statsQueryKeys = {
  all: ["stats"] as const,
  current: () => [...statsQueryKeys.all, "current"] as const,
};

export function useStats(
  initialData?: TransactionStatsResponse | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: statsQueryKeys.current(),
    queryFn: () => statsApi.getStats(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

