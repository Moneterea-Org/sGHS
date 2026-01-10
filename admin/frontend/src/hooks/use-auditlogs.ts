import { useQuery } from "@tanstack/react-query";

import { auditlogsService } from "@/services/auditlogs.service";
import { AuditLogPayload } from "@/types/auditlogs";

// Get staff audit logs
// Dynamic data: audit logs change frequently, cache for 1 minute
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
    staleTime: 1 * 60 * 1000, // 1 minute - dynamic data
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes for real-time updates
  });
}

// Get all staff audit logs
// Dynamic data: audit logs change frequently, cache for 1 minute
export function useAllStaffAuditLogs(initialData?: AuditLogPayload[]) {
  return useQuery({
    queryKey: ["staff", "audit-logs"],
    queryFn: () => auditlogsService.getAllAuditLogs(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 1 * 60 * 1000, // 1 minute - dynamic data
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes for real-time updates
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
