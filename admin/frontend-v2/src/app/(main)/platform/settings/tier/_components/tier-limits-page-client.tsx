"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useTierLimits } from "@/hooks/use-tier-limits";

import { TierLimitsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function TierLimitsPageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-[400px]" />
    </div>
  );
}

export function TierLimitsPageClient() {
  const { data, error, isLoading } = useTierLimits();
  const tierLimits = data ?? [];
  const showStats = !error || tierLimits.length > 0;

  if (isLoading && tierLimits.length === 0) {
    return <TierLimitsPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-bold">Tier Limits</h1>
        <p className="text-muted-foreground">Manage transaction limits for each KYC tier level.</p>
      </div>
      {showStats && <SectionCards tierLimits={tierLimits} />}
      <TierLimitsDataTable data={tierLimits} isLoading={isLoading} error={error} />
    </div>
  );
}

