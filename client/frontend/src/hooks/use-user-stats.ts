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
// Semi-static data - updates every minute
export function useUserStats(initialData?: UserStats | null) {
  return useQuery<UserStats>({
    queryKey: userStatsQueryKeys.detail("current"),
    queryFn: () => userStatsService.getUserStats(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes - semi-static data
    gcTime: 1000 * 60 * 30, // 30 minutes - keep in cache
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

// Get full stats response (includes token.currentBalance and fiat.currentBalance)
// Semi-static data - updates every minute
export function useFullStats(initialData?: ApiStatsResponse | null) {
  return useQuery<ApiStatsResponse>({
    queryKey: userStatsQueryKeys.full(),
    queryFn: () => userStatsService.getFullStats(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes - semi-static data
    gcTime: 1000 * 60 * 30, // 30 minutes - keep in cache
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

