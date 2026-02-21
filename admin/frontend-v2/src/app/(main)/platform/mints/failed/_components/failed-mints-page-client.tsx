"use client";

import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useMintsFailed } from "@/hooks/use-mints";
import type { FailedMint } from "@/lib/api/mints";
import { FailedMintsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function buildStats(mints: FailedMint[]) {
  const users = new Set<string>();
  let totalAmount = 0, totalCrypto = 0;
  let currency = "GHS";
  for (const m of mints) {
    users.add(m.user?.id ?? m.user?.email ?? m.id);
    totalAmount += m.fiatAmount;
    totalCrypto += m.cryptoAmount;
    if (m.currency) currency = m.currency;
  }
  return { total: mints.length, totalAmount, currency, uniqueUsers: users.size, totalCryptoAmount: totalCrypto };
}

function PageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        {[1,2,3,4].map((i) => <Skeleton key={i} className="h-28" />)}
      </div>
      <div className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2"><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-72" /></div>
          <div className="flex items-center gap-2"><Skeleton className="h-9 w-48" /><Skeleton className="h-9 w-24" /></div>
        </div>
        <div className="overflow-hidden rounded-lg border"><div className="space-y-2 p-4">{[1,2,3,4,5].map((i) => <Skeleton key={i} className="h-5 w-full" />)}</div></div>
      </div>
    </div>
  );
}

interface FailedMintsPageClientProps {
  initialData: { mints: FailedMint[]; pagination: { total: number; limit: number; offset: number; hasMore: boolean } };
  initialDataUpdatedAt?: number;
}

export function FailedMintsPageClient({ initialData, initialDataUpdatedAt }: FailedMintsPageClientProps) {
  const { data, error, isLoading } = useMintsFailed(initialData, initialDataUpdatedAt);
  const mints = data?.mints ?? initialData.mints ?? [];
  const stats = useMemo(() => buildStats(mints), [mints]);
  const showStats = !error || mints.length > 0;
  if (isLoading && mints.length === 0) return <PageSkeleton />;
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <FailedMintsDataTable data={mints} isLoading={isLoading} error={error ?? undefined} />
    </div>
  );
}
