"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useRolesList } from "@/hooks/use-roles";
import type { RoleSummary } from "@/lib/api/roles";

import { RolesDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function RolesPageSkeleton() {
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

const buildStats = (roles: RoleSummary[]) => {
  const stats = {
    total: roles.length,
    active: 0,
    inactive: 0,
    pending: 0,
    system: 0,
    custom: 0,
  };

  for (const role of roles) {
    const status = role.status?.toLowerCase();
    const type = role.type?.toLowerCase();

    if (status === "active") stats.active += 1;
    if (status === "inactive") stats.inactive += 1;
    if (status === "pending") stats.pending += 1;
    if (type === "system") stats.system += 1;
    if (type === "custom") stats.custom += 1;
  }

  return stats;
};

export function RolesPageClient() {
  const { data, error, isLoading } = useRolesList();
  const roles = data ?? [];
  const stats = useMemo(() => buildStats(roles), [roles]);
  const showStats = !error || roles.length > 0;

  if (isLoading && roles.length === 0) {
    return <RolesPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <RolesDataTable data={roles} isLoading={isLoading} error={error} />
    </div>
  );
}
