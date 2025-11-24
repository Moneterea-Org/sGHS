import { useQuery } from "@tanstack/react-query";
import { userStatsService, type ApiStatsResponse } from "@/services/user-stats.service";
import { UserStats } from "@/types/user-stats";

// Centralized query keys
const userStatsQueryKeys = {
  all: ["user-stats"] as const,
  details: () => [...userStatsQueryKeys.all, "detail"] as const,
  detail: (userId: string) => [...userStatsQueryKeys.details(), userId] as const,
  full: () => [...userStatsQueryKeys.all, "full"] as const,
};

// Get user stats (no userId needed - endpoint uses authenticated user)
export function useUserStats(initialData?: UserStats | null) {
  return useQuery<UserStats>({
    queryKey: userStatsQueryKeys.detail("current"),
    queryFn: () => userStatsService.getUserStats(),
    initialData: initialData ?? undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Get full stats response (includes token.currentBalance and fiat.currentBalance)
export function useFullStats(initialData?: ApiStatsResponse | null) {
  return useQuery<ApiStatsResponse>({
    queryKey: userStatsQueryKeys.full(),
    queryFn: () => userStatsService.getFullStats(),
    initialData: initialData ?? undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

