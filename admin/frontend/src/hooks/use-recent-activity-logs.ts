import { useQuery } from "@tanstack/react-query";

import { recentActivityService } from "@/services/recent-activity.service";

// Get staff activity logs
export function useStaffActivityLogs(staffId: string) {
  return useQuery({
    queryKey: ["staff", staffId, "activity-logs"],
    queryFn: () => recentActivityService.getActivityLogs(staffId),
    enabled: !!staffId,
  });
}
