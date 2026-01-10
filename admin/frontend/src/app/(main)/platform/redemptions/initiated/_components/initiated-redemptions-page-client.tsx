"use client";

import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useInitiatedRedemptions } from "@/hooks/use-initiated-redemptions";
import { PendingRedemption } from "@/types/pending-redemptions";

import { DataTable } from "./data-table";

interface InitiatedRedemptionsPageClientProps {
  initialData?: PendingRedemption[];
}

export function InitiatedRedemptionsPageClient({
  initialData,
}: InitiatedRedemptionsPageClientProps) {
  const { data, isLoading, isError, error } = useInitiatedRedemptions(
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
              Initiated Redemptions
            </h1>
            <p className="text-muted-foreground">
              Redemptions waiting for users to send sGHS tokens to the burn wallet.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading initiated redemptions...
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
              Initiated Redemptions
            </h1>
            <p className="text-muted-foreground">
              Redemptions waiting for users to send sGHS tokens to the burn wallet.
            </p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message ||
              "Failed to load initiated redemptions. Please try again."}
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
              Initiated Redemptions
            </h1>
            <p className="text-muted-foreground">
              Redemptions waiting for users to send sGHS tokens to the burn wallet.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
          <div className="text-center">
            <p className="text-muted-foreground">
              No initiated redemptions found.
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              All redemptions have been processed or there are no initiated
              transactions waiting for sGHS transfers.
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
            Initiated Redemptions
          </h1>
          <p className="text-muted-foreground">
            Redemptions waiting for users to send sGHS tokens to the burn wallet.
            Use the "Check Transaction" button to manually verify if tokens have
            been sent.
          </p>
        </div>
      </div>

      {/* Summary Card */}
      <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 dark:border-orange-800 dark:bg-orange-950">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-orange-800 dark:text-orange-200">
              Awaiting sGHS Transfer
            </p>
            <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">
              {currentData.length}
            </p>
            <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
              Users have initiated redemption but haven't sent tokens yet. Check
              transactions manually or wait for automatic detection.
            </p>
          </div>
        </div>
      </div>

      <DataTable data={currentData} />
    </div>
  );
}

