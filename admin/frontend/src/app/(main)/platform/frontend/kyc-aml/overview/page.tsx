"use client";

import { KYCStatisticsCards } from "./_components/kyc-statistics-cards";
import { StatusDistributionChart } from "./_components/status-distribution-chart";
import { RiskRatingChart } from "./_components/risk-rating-chart";
import { RecentSubmissionsTable } from "./_components/recent-submissions-table";
import { ProcessingMetrics } from "./_components/processing-metrics";
import { useKycAmlOverview } from "@/hooks/frontend/use-kyc";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function KYCALMPage() {
  const { data, isLoading, isError, error } = useKycAmlOverview();

  if (isLoading) {
    return (
      <div className="@container/main flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Loading KYC/AML overview...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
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
      <KYCStatisticsCards data={data} />

      {/* Charts Row - Three charts in one row */}
      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 @5xl:grid-cols-3">
        <StatusDistributionChart data={data} />
        <RiskRatingChart data={data} />
        <ProcessingMetrics data={data} />
      </div>

      {/* Recent Submissions Table */}
      <RecentSubmissionsTable data={data} />
    </div>
  );
}
