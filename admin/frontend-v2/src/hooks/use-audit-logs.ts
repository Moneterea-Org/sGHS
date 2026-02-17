"use client";

import { useQuery } from "@tanstack/react-query";

import { auditLogsApi, type AuditLogEntry } from "@/lib/api/audit-logs";

export const auditLogsQueryKeys = {
  all: ["audit-logs"] as const,
  list: () => [...auditLogsQueryKeys.all, "list"] as const,
};

export function useAuditLogsList(options?: { enabled?: boolean }) {
  return useQuery<AuditLogEntry[]>({
    queryKey: auditLogsQueryKeys.list(),
    queryFn: () => auditLogsApi.getAll(),
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
  });
}
