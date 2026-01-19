"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuditLogsList } from "@/hooks/use-audit-logs";
import type { AuditLogEntry } from "@/lib/api/audit-logs";

import { AuditLogsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function AuditLogsPageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <div className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <div className="space-y-2 p-4">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

const buildStats = (logs: AuditLogEntry[]) => {
  const stats = {
    total: logs.length,
    success: 0,
    failed: 0,
    high: 0,
  };

  for (const log of logs) {
    if (log.status === "success") stats.success += 1;
    if (log.status === "failed") stats.failed += 1;
    if (log.severity === "high") stats.high += 1;
  }

  return stats;
};

export function AuditLogsPageClient() {
  const { data, error, isLoading } = useAuditLogsList();
  const logs = data ?? [];
  const stats = useMemo(() => buildStats(logs), [logs]);
  const showStats = !error || logs.length > 0;

  if (isLoading && logs.length === 0) {
    return <AuditLogsPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <AuditLogsDataTable data={logs} isLoading={isLoading} error={error} />
    </div>
  );
}
