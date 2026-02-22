"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useMintsInitiated } from "@/hooks/use-mints";
import type { InitiatedMint } from "@/lib/api/mints";

import { InitiatedMintsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function buildStats(mints: InitiatedMint[]) {
  const users = new Set<string>();
  let totalAmount = 0;
  let totalCrypto = 0;
  let currency = "GHS";
  for (const m of mints) {
    users.add(m.user?.id ?? m.user?.email ?? m.id);
    totalAmount += m.fiatAmount;
    totalCrypto += m.cryptoAmount;
    if (m.currency) currency = m.currency;
  }
  return {
    total: mints.length,
    totalAmount,
    currency,
    uniqueUsers: users.size,
    totalCryptoAmount: totalCrypto,
  };
}

function PageSkeleton() {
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
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface InitiatedMintsPageClientProps {
  initialData: { mints: InitiatedMint[]; pagination: { total: number; limit: number; offset: number; hasMore: boolean } };
  initialDataUpdatedAt?: number;
}

export function InitiatedMintsPageClient({
  initialData,
  initialDataUpdatedAt,
}: InitiatedMintsPageClientProps) {
  const { data, error, isLoading } = useMintsInitiated(initialData, initialDataUpdatedAt);
  const mints = data?.mints ?? initialData.mints ?? [];
  const stats = useMemo(() => buildStats(mints), [mints]);
  const showStats = !error || mints.length > 0;

  if (isLoading && mints.length === 0) {
    return <PageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <InitiatedMintsDataTable data={mints} isLoading={isLoading} error={error ?? undefined} />
    </div>
  );
}
