"use client";

import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useFailedRedemptions } from "@/hooks/use-failed-redemptions";
import { FailedRedemption } from "@/services/failed-redemptions.service";

import { DataTable } from "./data-table";

interface FailedRedemptionsPageClientProps {
  initialData?: FailedRedemption[];
}

export function FailedRedemptionsPageClient({
  initialData,
}: FailedRedemptionsPageClientProps) {
  const { data, isLoading, isError, error } = useFailedRedemptions(
    undefined,
    undefined,
    initialData
  );

  // Use data from query or fallback to initialData - ensures data is always available
  const currentData = data ?? initialData ?? [];

  // Show loading state only if we don't have initialData
  if (isLoading && !initialData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Failed Redemptions
            </h1>
            <p className="text-muted-foreground">
              View and manage failed redemption transactions. Refund tokens to users when needed.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading failed redemptions...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isError && currentData.length === 0) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Failed Redemptions
            </h1>
            <p className="text-muted-foreground">
              View and manage failed redemption transactions. Refund tokens to users when needed.
            </p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message ||
              "Failed to load failed redemptions. Please try again."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!currentData || currentData.length === 0) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Failed Redemptions
            </h1>
            <p className="text-muted-foreground">
              View and manage failed redemption transactions. Refund tokens to users when needed.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium text-muted-foreground">
              No failed redemptions
            </p>
            <p className="text-sm text-muted-foreground">
              All redemptions are processing successfully.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Failed Redemptions
          </h1>
          <p className="text-muted-foreground">
            View and manage failed redemption transactions. Refund tokens to users when needed.
          </p>
        </div>
      </div>

      <DataTable data={currentData} />
    </div>
  );
}

