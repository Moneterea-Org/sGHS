"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useStaffList } from "@/hooks/use-staff-list";
import type { StaffListItem } from "@/lib/api/staff";

import { StaffDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function StaffPageSkeleton() {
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

const buildStats = (staff: StaffListItem[]) => {
  const stats = {
    total: staff.length,
    active: 0,
    pending: 0,
    inactive: 0,
    suspended: 0,
  };

  for (const member of staff) {
    if (member.status === "active") stats.active += 1;
    if (member.status === "pending_approval") stats.pending += 1;
    if (member.status === "inactive") stats.inactive += 1;
    if (member.status === "suspended") stats.suspended += 1;
  }

  return stats;
};

export function StaffPageClient() {
  const { data, error, isLoading } = useStaffList();
  const staff = data ?? [];
  const stats = useMemo(() => buildStats(staff), [staff]);
  const showStats = !error || staff.length > 0;

  if (isLoading && staff.length === 0) {
    return <StaffPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <StaffDataTable data={staff} isLoading={isLoading} error={error} />
    </div>
  );
}
