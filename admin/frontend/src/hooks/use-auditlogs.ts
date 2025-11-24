import { useQuery } from "@tanstack/react-query";

import { auditlogsService } from "@/services/auditlogs.service";

// Get staff audit logs
export function useStaffAuditLogs(staffId: string) {
  return useQuery({
    queryKey: ["staff", staffId, "audit-logs"],
    queryFn: () => auditlogsService.getAuditLogs(staffId),
    enabled: !!staffId,
  });
}

// Get all staff audit logs
export function useAllStaffAuditLogs() {
  return useQuery({
    queryKey: ["staff", "audit-logs"],
    queryFn: () => auditlogsService.getAllAuditLogs(),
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
