import { useQuery } from "@tanstack/react-query";

import { recentActivityService } from "@/services/recent-activity.service";

// Get staff activity logs
// Dynamic data: activity logs change frequently, cache for 1 minute
export function useStaffActivityLogs(
  staffId: string,
  initialData?: any[]
) {
  return useQuery({
    queryKey: ["staff", staffId, "activity-logs"],
    queryFn: () => recentActivityService.getActivityLogs(staffId),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    enabled: !!staffId,
    staleTime: 1 * 60 * 1000, // 1 minute - dynamic data
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes for real-time updates
  });
}
