import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { dashboardService } from "@/services/dashboard.service";
import { DashboardData } from "@/types/dashboard";

// Centralized query keys
export const dashboardQueryKeys = {
  all: ["dashboard"] as const,
  dashboard: () => [...dashboardQueryKeys.all, "data"] as const,
};

// Get dashboard data
export function useDashboard(initialData?: DashboardData) {
  return useQuery<DashboardData, AxiosError>({
    queryKey: dashboardQueryKeys.dashboard(),
    queryFn: () => dashboardService.getDashboardData(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
    refetchOnWindowFocus: false,
  });
}
