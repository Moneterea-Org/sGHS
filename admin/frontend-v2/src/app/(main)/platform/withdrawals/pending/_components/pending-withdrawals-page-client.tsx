"use client";

import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useWithdrawalsPending } from "@/hooks/use-withdrawals";
import type { PendingWithdrawal } from "@/lib/api/withdrawals";
import { PendingWithdrawalsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function buildStats(withdrawals: PendingWithdrawal[]) {
  const users = new Set<string>();
  let totalAmount = 0;
  let currency = "GHS";
  for (const w of withdrawals) {
    users.add(w.user?.id ?? w.user?.email ?? w.id);
    totalAmount += w.amount;
    if (w.currency) currency = w.currency;
  }
  return { total: withdrawals.length, totalAmount, currency, uniqueUsers: users.size };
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

interface PendingWithdrawalsPageClientProps {
  initialData: { withdrawals: PendingWithdrawal[]; pagination: { total: number; limit: number; offset: number; hasMore: boolean } };
  initialDataUpdatedAt?: number;
}

export function PendingWithdrawalsPageClient({ initialData, initialDataUpdatedAt }: PendingWithdrawalsPageClientProps) {
  const { data, error, isLoading } = useWithdrawalsPending(initialData, initialDataUpdatedAt);
  const withdrawals = data?.withdrawals ?? initialData.withdrawals ?? [];
  const stats = useMemo(() => buildStats(withdrawals), [withdrawals]);
  const showStats = !error || withdrawals.length > 0;
  if (isLoading && withdrawals.length === 0) return <PageSkeleton />;
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <PendingWithdrawalsDataTable data={withdrawals} isLoading={isLoading} error={error ?? undefined} />
    </div>
  );
}
