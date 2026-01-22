import { useQuery } from "@tanstack/react-query";
import { dashboardApi, type DashboardSummaryResponse } from "@/lib/api/dashboard";

export const dashboardSummaryQueryKeys = {
  all: ["dashboard-summary"] as const,
  summary: () => [...dashboardSummaryQueryKeys.all, "current"] as const,
};

export function useDashboardSummary() {
  return useQuery<DashboardSummaryResponse>({
    queryKey: dashboardSummaryQueryKeys.summary(),
    queryFn: () => dashboardApi.getSummary(),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}
