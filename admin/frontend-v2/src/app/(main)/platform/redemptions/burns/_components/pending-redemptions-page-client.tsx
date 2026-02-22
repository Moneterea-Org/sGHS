"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { usePendingRedemptions } from "@/hooks/use-pending-redemptions";
import { useBurnedRedemptions } from "@/hooks/use-burned-redemptions";
import type { PendingRedemption, BurnedRedemption } from "@/lib/api/redemptions";

import { PendingRedemptionsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

export type PendingOrBurnedRedemption = PendingRedemption | BurnedRedemption;

function PendingRedemptionsPageSkeleton() {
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

const buildStats = (redemptions: PendingOrBurnedRedemption[]) => {
  const totalsByCurrency = new Map<string, number>();
  const users = new Set<string>();
  let totalCryptoAmount = 0;

  for (const redemption of redemptions) {
    users.add(redemption.user?.id ?? redemption.user?.email ?? redemption.id);
    const current = totalsByCurrency.get(redemption.currency) ?? 0;
    totalsByCurrency.set(redemption.currency, current + redemption.fiatAmount);
    totalCryptoAmount += redemption.cryptoAmount;
  }

  const [primaryCurrency] = Array.from(totalsByCurrency.entries()).sort((a, b) => b[1] - a[1])[0] ?? [];
  const totalAmount = primaryCurrency ? totalsByCurrency.get(primaryCurrency) ?? 0 : 0;
  const averageAmount = redemptions.length ? totalAmount / redemptions.length : 0;
  const averageCryptoAmount = redemptions.length ? totalCryptoAmount / redemptions.length : 0;

  return {
    total: redemptions.length,
    totalAmount,
    currency: primaryCurrency,
    uniqueUsers: users.size,
    averageAmount,
    totalCryptoAmount,
    averageCryptoAmount,
  };
};

/** Combine pending and burned, pending first then burned, each sorted by createdAt desc. */
function combinePendingAndBurned(
  pending: PendingRedemption[],
  burned: BurnedRedemption[]
): PendingOrBurnedRedemption[] {
  const byDate = (a: { createdAt: string }, b: { createdAt: string }) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  const pendingSorted = [...pending].sort(byDate);
  const burnedSorted = [...burned].sort(byDate);
  return [...pendingSorted, ...burnedSorted];
}

export function PendingRedemptionsPageClient() {
  const { data: pendingData, error: pendingError, isLoading: pendingLoading } = usePendingRedemptions();
  const { data: burnedData, error: burnedError, isLoading: burnedLoading } = useBurnedRedemptions();

  const redemptions = useMemo(
    () =>
      combinePendingAndBurned(
        pendingData?.redemptions ?? [],
        burnedData?.redemptions ?? []
      ),
    [pendingData?.redemptions, burnedData?.redemptions]
  );

  const stats = useMemo(() => buildStats(redemptions), [redemptions]);
  const isLoading = pendingLoading || burnedLoading;
  const error = pendingError ?? burnedError;
  const showStats = !error || redemptions.length > 0;

  if (isLoading && redemptions.length === 0) {
    return <PendingRedemptionsPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <PendingRedemptionsDataTable data={redemptions} isLoading={isLoading} error={error} />
    </div>
  );
}
