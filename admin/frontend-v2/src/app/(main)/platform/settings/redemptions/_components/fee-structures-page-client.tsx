"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useFeeStructures } from "@/hooks/use-fee-structures";
import type { FeeStructure } from "@/lib/api/fee-structures";

import { FeeStructuresDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function FeeStructuresPageSkeleton() {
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

export function FeeStructuresPageClient({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData: FeeStructure[];
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = useFeeStructures(initialData, initialDataUpdatedAt);
  const feeStructures = data ?? initialData;

  if (isLoading && !initialData) {
    return <FeeStructuresPageSkeleton />;
  }

  if (error && !initialData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Unable to load fee structures. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-bold">Redemption Fees</h1>
        <p className="text-muted-foreground">Manage redemption fee structures and rates.</p>
      </div>
      <SectionCards feeStructures={feeStructures} />
      <FeeStructuresDataTable data={feeStructures} isLoading={isLoading} error={error} />
    </div>
  );
}

