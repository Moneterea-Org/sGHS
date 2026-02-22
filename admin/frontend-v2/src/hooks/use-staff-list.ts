"use client";

import { useQuery } from "@tanstack/react-query";

import { staffApi, type StaffListItem } from "@/lib/api/staff";

export const staffQueryKeys = {
  all: ["staff"] as const,
  list: () => [...staffQueryKeys.all, "list"] as const,
  detail: (staffId: string) => [...staffQueryKeys.all, "detail", staffId] as const,
  documents: (staffId: string) => [...staffQueryKeys.all, "documents", staffId] as const,
  auditLogs: (staffId: string) => [...staffQueryKeys.all, "audit-logs", staffId] as const,
  activityLogs: (staffId: string) => [...staffQueryKeys.all, "activity-logs", staffId] as const,
};

export function useStaffList(
  initialData?: StaffListItem[],
  initialDataUpdatedAt?: number,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: staffQueryKeys.list(),
    queryFn: () => staffApi.getAll(),
    initialData,
    initialDataUpdatedAt,
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}
