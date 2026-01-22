"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardApi, type DashboardDataResponse } from "@/lib/api/dashboard";

export const dashboardQueryKeys = {
  all: ["dashboard"] as const,
  data: () => [...dashboardQueryKeys.all, "data"] as const,
};

export function useDashboardData(
  initialData?: DashboardDataResponse,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: dashboardQueryKeys.data(),
    queryFn: () => dashboardApi.getDashboardData(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

