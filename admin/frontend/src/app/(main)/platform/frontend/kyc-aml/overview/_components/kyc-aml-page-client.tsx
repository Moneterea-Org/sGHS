"use client";

import dynamic from "next/dynamic";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

import { useKycAmlOverview } from "@/hooks/frontend/use-kyc";
import { KycAmlOverview } from "./schema";

// Lightweight components - import normally
import { KYCStatisticsCards } from "./kyc-statistics-cards";
import { RecentSubmissionsTable } from "./recent-submissions-table";
import { ProcessingMetrics } from "./processing-metrics";

// Dynamically import heavy chart components (Recharts ~200KB)
const StatusDistributionChart = dynamic(
  () => import("./status-distribution-chart").then((mod) => ({
    default: mod.StatusDistributionChart,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-[300px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
    ssr: false,
  }
);

const RiskRatingChart = dynamic(
  () => import("./risk-rating-chart").then((mod) => ({
    default: mod.RiskRatingChart,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-[300px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
    ssr: false,
  }
);

interface KYCALMPageClientProps {
  initialData?: KycAmlOverview;
  initialDataUpdatedAt?: number;
}

export function KYCALMPageClient({
  initialData,
  initialDataUpdatedAt,
}: KYCALMPageClientProps) {
  const { data, isLoading, isError, error } = useKycAmlOverview(
    initialData,
    initialDataUpdatedAt
  );

  // Use data from query or fallback to initialData - ensures data is always available
  const currentData = data ?? initialData;

  // Show loading state only if we don't have initialData
  if (isLoading && !initialData) {
    return (
      <div className="@container/main flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Loading KYC/AML overview...</p>
        </div>
      </div>
    );
  }

  if (isError && !currentData) {
    return (
      <div className="@container/main">
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof Error
              ? error.message
              : "Failed to load KYC/AML overview data"}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!currentData) {
    return (
      <div className="@container/main">
        <Alert variant="destructive">
          <AlertDescription>
            No KYC/AML overview data available
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            sGHS Platform KYC/AML
          </h1>
          <p className="text-muted-foreground">
            Manage KYC/AML processes and compliance.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <KYCStatisticsCards data={currentData} />

      {/* Charts Row - Three charts in one row */}
      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 @5xl:grid-cols-3">
        <StatusDistributionChart data={currentData} />
        <RiskRatingChart data={currentData} />
        <ProcessingMetrics data={currentData} />
      </div>

      {/* Recent Submissions Table */}
      <RecentSubmissionsTable data={currentData} />
    </div>
  );
}

