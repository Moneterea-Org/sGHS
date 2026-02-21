"use client";

import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePayoutsCompleted } from "@/hooks/use-payouts";
import type { CompletedPayout } from "@/lib/api/payouts";
import { CompletedPayoutsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function buildStats(payouts: CompletedPayout[]) {
  const users = new Set<string>();
  let totalAmount = 0;
  let currency = "GHS";
  for (const p of payouts) {
    users.add(p.user?.id ?? p.user?.email ?? p.id);
    totalAmount += p.amount;
    if (p.currency) currency = p.currency;
  }
  return { total: payouts.length, totalAmount, currency, uniqueUsers: users.size };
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

interface CompletedPayoutsPageClientProps {
  initialData: { payouts: CompletedPayout[]; pagination: { total: number; limit: number; offset: number; hasMore: boolean } };
  initialDataUpdatedAt?: number;
}

export function CompletedPayoutsPageClient({ initialData, initialDataUpdatedAt }: CompletedPayoutsPageClientProps) {
  const { data, error, isLoading } = usePayoutsCompleted(initialData, initialDataUpdatedAt);
  const payouts = data?.payouts ?? initialData.payouts ?? [];
  const stats = useMemo(() => buildStats(payouts), [payouts]);
  const showStats = !error || payouts.length > 0;
  if (isLoading && payouts.length === 0) return <PageSkeleton />;
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <CompletedPayoutsDataTable data={payouts} isLoading={isLoading} error={error ?? undefined} />
    </div>
  );
}
