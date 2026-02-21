"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useBurnedRedemptions } from "@/hooks/use-burned-redemptions";
import type { BurnedRedemption, BurnedRedemptionsResponse } from "@/lib/api/redemptions";

import { BurnedRedemptionsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function BurnedRedemptionsPageSkeleton() {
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

const buildStats = (redemptions: BurnedRedemption[]) => {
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

interface BurnedRedemptionsPageClientProps {
  initialData?: BurnedRedemptionsResponse | null;
  initialDataUpdatedAt?: number;
}

export function BurnedRedemptionsPageClient({
  initialData,
  initialDataUpdatedAt,
}: BurnedRedemptionsPageClientProps) {
  const { data, error, isLoading } = useBurnedRedemptions(undefined, initialData, initialDataUpdatedAt);
  const currentData = data ?? initialData;
  const redemptions = currentData?.redemptions ?? [];
  const stats = useMemo(() => buildStats(redemptions), [redemptions]);
  const showStats = !error || redemptions.length > 0;

  if (isLoading && redemptions.length === 0) {
    return <BurnedRedemptionsPageSkeleton />;
  }

  // Create a stable key based on redemption IDs to force table re-render when data changes
  const tableKey = useMemo(
    () => redemptions.map((r) => r.id).join("-") || "empty",
    [redemptions]
  );

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <BurnedRedemptionsDataTable key={tableKey} data={redemptions} isLoading={isLoading} error={error} />
    </div>
  );
}

