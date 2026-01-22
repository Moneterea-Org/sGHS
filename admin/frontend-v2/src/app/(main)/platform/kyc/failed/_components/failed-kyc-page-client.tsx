"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useFailedKyc } from "@/hooks/use-failed-kyc";
import type { FailedKycRecord } from "@/lib/api/kyc";

import { FailedKycDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function FailedKycPageSkeleton() {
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

const buildStats = (records: FailedKycRecord[]) => {
  const individualCount = records.filter((record) => record.type === "INDIVIDUAL").length;
  const businessCount = records.filter((record) => record.type === "BUSINESS").length;
  const reasonCount = records.reduce((acc, record) => {
    const reason = record.rejectionReason?.trim();
    if (!reason) return acc;
    acc.set(reason, (acc.get(reason) ?? 0) + 1);
    return acc;
  }, new Map<string, number>());
  const topReason = Array.from(reasonCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];

  return {
    total: records.length,
    individualCount,
    businessCount,
    topReason,
  };
};

export function FailedKycPageClient() {
  const { data, error, isLoading } = useFailedKyc();
  const records = data ?? [];
  const stats = useMemo(() => buildStats(records), [records]);
  const showStats = !error || records.length > 0;

  if (isLoading && records.length === 0) {
    return <FailedKycPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <FailedKycDataTable data={records} isLoading={isLoading} error={error} />
    </div>
  );
}
