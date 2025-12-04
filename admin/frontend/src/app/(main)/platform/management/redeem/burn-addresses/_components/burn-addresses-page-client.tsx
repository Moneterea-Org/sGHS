"use client";

import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useBurnAddresses } from "@/hooks/use-burn-addresses";
import { BurnAddressesResponse } from "@/types/burn-addresses";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { DataTable } from "./data-table";

interface BurnAddressesPageClientProps {
  initialData?: BurnAddressesResponse | null;
}

export function BurnAddressesPageClient({
  initialData,
}: BurnAddressesPageClientProps) {
  // Use the query hook for real-time updates
  const { data, isLoading, isError, error } = useBurnAddresses(
    initialData ?? undefined
  );

  // Use data from query or fallback to initialData - ensures data is always available
  const currentData = data ?? initialData;

  // Show loading state only if we don't have initialData
  if (isLoading && !initialData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Burn Addresses</h1>
            <p className="text-muted-foreground">
              Manage our burn addresses for redeeming. These are the addresses that will be used to burn the tokens when redeeming.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading burn addresses...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError && !currentData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Burn Addresses</h1>
            <p className="text-muted-foreground">
              Manage our burn addresses for redeeming. These are the addresses that will be used to burn the tokens when redeeming.
            </p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message || "Failed to load burn addresses. Please try again."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const burnAddresses = currentData?.burnAddresses || [];
  const instructions = currentData?.instructions || "";

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4 pb-8">
        <div className="space-y-2 mb-16">
          <h1 className="text-2xl font-bold tracking-tight">Burn Addresses</h1>
          <p className="text-muted-foreground">
            Manage our burn addresses for redeeming. These are the addresses that will be used to burn the tokens when redeeming.
          </p>
        </div>
        <div className="mt-8 space-y-6">
          {instructions && (
            <Card>
              <CardHeader>
                <CardTitle>Instructions</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{instructions}</CardDescription>
              </CardContent>
            </Card>
          )}
          <DataTable data={burnAddresses} />
        </div>
      </div>
    </div>
  );
}

