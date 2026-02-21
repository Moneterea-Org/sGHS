"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { usePermissionsList } from "@/hooks/use-permissions";
import type { PermissionSummary } from "@/lib/api/permissions";

import { PermissionsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function PermissionsPageSkeleton() {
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

const buildStats = (permissions: PermissionSummary[]) => {
  const stats = {
    total: permissions.length,
    active: 0,
    inactive: 0,
    deprecated: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  for (const permission of permissions) {
    const status = permission.status?.toLowerCase();
    const risk = permission.riskLevel?.toLowerCase();

    if (status === "active") stats.active += 1;
    if (status === "inactive") stats.inactive += 1;
    if (status === "deprecated") stats.deprecated += 1;
    if (risk === "high") stats.high += 1;
    if (risk === "medium") stats.medium += 1;
    if (risk === "low") stats.low += 1;
  }

  return stats;
};

export function PermissionsPageClient() {
  const { data, error, isLoading } = usePermissionsList();
  const permissions = data ?? [];
  const stats = useMemo(() => buildStats(permissions), [permissions]);
  const showStats = !error || permissions.length > 0;

  if (isLoading && permissions.length === 0) {
    return <PermissionsPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <PermissionsDataTable data={permissions} isLoading={isLoading} error={error} />
    </div>
  );
}
