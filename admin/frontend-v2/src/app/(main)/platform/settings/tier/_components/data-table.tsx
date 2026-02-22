"use client";
"use no memo";

import * as React from "react";
import { Search, Shield } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import type { TierLimit } from "@/lib/api/tier-limits";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { tierLimitColumns } from "./columns";

interface TierLimitsDataTableProps {
  data: TierLimit[];
  isLoading: boolean;
  error?: Error | null;
}

function TierLimitsTableSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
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
  );
}

export function TierLimitsDataTable({ data: initialData, isLoading, error }: TierLimitsDataTableProps) {
  // Stable data reference so the table & pagination react correctly to cache updates
  const [data, setData] = React.useState(() => initialData);
  const prevDataRef = React.useRef(initialData);

  // Update local data only when the incoming IDs or values actually change
  React.useEffect(() => {
    const prevKey = prevDataRef.current.map((d) => `${d.tier}:${d.singleMint}:${d.dailyMint}`).sort().join(",");
    const newKey = initialData.map((d) => `${d.tier}:${d.singleMint}:${d.dailyMint}`).sort().join(",");

    if (prevKey !== newKey) {
      setData(initialData);
      prevDataRef.current = initialData;
    }
  }, [initialData]);

  const table = useDataTableInstance({
    data,
    columns: tierLimitColumns,
    getRowId: (row) => row.tier,
  });

  const tierColumn = table.getColumn("tier");

  if (isLoading && data.length === 0) {
    return <TierLimitsTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Shield />
          </EmptyMedia>
          <EmptyTitle>Unable to load tier limits</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching tier limits. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Shield />
          </EmptyMedia>
          <EmptyTitle>No tier limits</EmptyTitle>
          <EmptyDescription>Tier limits will appear here once configured.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Tier Limits</h2>
          <p className="text-muted-foreground text-sm">Manage transaction limits for each KYC tier.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search tiers..."
              className="pl-8"
              value={(tierColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => tierColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={tierLimitColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
