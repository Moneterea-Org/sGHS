import { useQuery } from "@tanstack/react-query";

import { recentActivityService } from "@/services/recent-activity.service";

// Get staff activity logs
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
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}
