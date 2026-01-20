"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { usePendingDepositsList } from "@/hooks/use-pending-deposits";
import type { PendingDeposit } from "@/lib/api/fiat-transactions";

import { PendingDepositsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function PendingDepositsPageSkeleton() {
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

const buildStats = (deposits: PendingDeposit[]) => {
  const totalsByCurrency = new Map<string, number>();
  const users = new Set<string>();

  for (const deposit of deposits) {
    users.add(deposit.user?.id ?? deposit.user?.email ?? deposit.id);
    const current = totalsByCurrency.get(deposit.currency) ?? 0;
    totalsByCurrency.set(deposit.currency, current + deposit.amount);
  }

  const [primaryCurrency] = Array.from(totalsByCurrency.entries()).sort((a, b) => b[1] - a[1])[0] ?? [];
  const totalAmount = primaryCurrency ? totalsByCurrency.get(primaryCurrency) ?? 0 : 0;
  const averageAmount = deposits.length ? totalAmount / deposits.length : 0;

  return {
    total: deposits.length,
    totalAmount,
    currency: primaryCurrency,
    uniqueUsers: users.size,
    averageAmount,
  };
};

export function PendingDepositsPageClient() {
  const { data, error, isLoading } = usePendingDepositsList();
  const deposits = data?.deposits ?? [];
  const stats = useMemo(() => buildStats(deposits), [deposits]);
  const showStats = !error || deposits.length > 0;

  if (isLoading && deposits.length === 0) {
    return <PendingDepositsPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <PendingDepositsDataTable data={deposits} isLoading={isLoading} error={error} />
    </div>
  );
}
