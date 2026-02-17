"use client";

import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { usePendingRedemptions } from "@/hooks/use-pending-redemptions";
import { PendingRedemption } from "@/types/pending-redemptions";

import { DataTable } from "./data-table";

interface PendingRedemptionsPageClientProps {
  initialData?: PendingRedemption[];
}

export function PendingRedemptionsPageClient({
  initialData,
}: PendingRedemptionsPageClientProps) {
  const { data, isLoading, isError, error } = usePendingRedemptions(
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
              Pending Redemptions
            </h1>
            <p className="text-muted-foreground">
              Review and manage pending redemption transactions. Confirm sGHS
              burn and process fiat payouts.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading pending redemptions...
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
              Pending Redemptions
            </h1>
            <p className="text-muted-foreground">
              Review and manage pending redemption transactions. Confirm sGHS
              burn and process fiat payouts.
            </p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message ||
              "Failed to load pending redemptions. Please try again."}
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
              Pending Redemptions
            </h1>
            <p className="text-muted-foreground">
              Review and manage pending redemption transactions. Confirm sGHS
              burn and process fiat payouts.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
          <div className="text-center">
            <p className="text-muted-foreground">
              No pending redemptions found.
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              All redemptions have been processed or there are no pending
              transactions.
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
            Pending Redemptions
          </h1>
          <p className="text-muted-foreground">
            Review and manage pending redemption transactions. Confirm sGHS
            burn and process fiat payouts.
          </p>
        </div>
      </div>
      <DataTable data={currentData} />
    </div>
  );
}

