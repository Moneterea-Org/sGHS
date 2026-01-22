"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useApprovedKyc } from "@/hooks/use-approved-kyc";
import type { ApprovedKycRecord } from "@/lib/api/kyc";

import { ApprovedKycDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function ApprovedKycPageSkeleton() {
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
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-72" />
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

const buildStats = (records: ApprovedKycRecord[]) => {
  const individualCount = records.filter((record) => record.type === "INDIVIDUAL").length;
  const businessCount = records.filter((record) => record.type === "BUSINESS").length;
  const durations = records
    .map((record) => {
      if (!record.reviewedAt) return null;
      const submitted = new Date(record.submittedAt).getTime();
      const reviewed = new Date(record.reviewedAt).getTime();
      if (!Number.isFinite(submitted) || !Number.isFinite(reviewed)) return null;
      return Math.max(0, reviewed - submitted);
    })
    .filter((value): value is number => value !== null);
  const avgMs = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
  const avgDays = avgMs ? Math.max(1, Math.round(avgMs / (1000 * 60 * 60 * 24))) : 0;

  return {
    total: records.length,
    individualCount,
    businessCount,
    averageDays: avgDays,
  };
};

export function ApprovedKycPageClient() {
  const { data, error, isLoading } = useApprovedKyc();
  const records = data ?? [];
  const stats = useMemo(() => buildStats(records), [records]);
  const showStats = !error || records.length > 0;

  if (isLoading && records.length === 0) {
    return <ApprovedKycPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <ApprovedKycDataTable data={records} isLoading={isLoading} error={error} />
    </div>
  );
}
