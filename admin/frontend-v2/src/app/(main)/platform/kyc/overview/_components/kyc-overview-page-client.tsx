"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useKycStats } from "@/hooks/use-kyc-stats";
import type { KycStatsResponse } from "@/lib/api/kyc";

import { SectionCards } from "./section-cards";
import { KycStatusDistribution } from "./kyc-status-distribution";
import { RiskRatingDistribution } from "./risk-rating-distribution";
import { ProcessingTimeMetrics } from "./processing-time-metrics";
import { RecentKycSubmissions } from "./recent-kyc-submissions";

function KycOverviewPageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

export function KycOverviewPageClient({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData: KycStatsResponse;
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = useKycStats(initialData, initialDataUpdatedAt);
  const stats = data ?? initialData;

  if (isLoading && !initialData) {
    return <KycOverviewPageSkeleton />;
  }

  if (error && !initialData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Unable to load KYC statistics. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h2 className="text-2xl font-bold">KYC Overview</h2>
        <p className="text-muted-foreground text-sm">View and manage KYC statistics and trends.</p>
      </div>
      <SectionCards stats={stats} />
      <div className="grid gap-4 md:grid-cols-3">
        <KycStatusDistribution stats={stats} />
        <RiskRatingDistribution riskRatings={stats.riskRatings} />
        <ProcessingTimeMetrics processingTimes={stats.processingTimes} />
      </div>
      <RecentKycSubmissions />
    </div>
  );
}

