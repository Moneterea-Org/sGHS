import { useQuery } from "@tanstack/react-query";

import { auditlogsService } from "@/services/auditlogs.service";
import { AuditLogPayload } from "@/types/auditlogs";

// Get staff audit logs
export function useStaffAuditLogs(
  staffId: string,
  initialData?: AuditLogPayload[]
) {
  return useQuery({
    queryKey: ["staff", staffId, "audit-logs"],
    queryFn: () => auditlogsService.getAuditLogs(staffId),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    enabled: !!staffId,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}

// Get all staff audit logs
export function useAllStaffAuditLogs(initialData?: AuditLogPayload[]) {
  return useQuery({
    queryKey: ["staff", "audit-logs"],
    queryFn: () => auditlogsService.getAllAuditLogs(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds - data is fresh for 30s
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}

// Get staff detailed audit log by ID
export function useDetailedAuditLog(logId: string) {
  return useQuery({
    queryKey: ["audit-log", logId],
    queryFn: () => auditlogsService.getDetailedAuditLog(logId),
    enabled: !!logId,
  });
}
