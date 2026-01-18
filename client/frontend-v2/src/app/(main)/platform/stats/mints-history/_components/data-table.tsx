"use client";

import { useMints } from "@/hooks/use-mints";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { Skeleton } from "@/components/ui/skeleton";
import { mintColumns } from "./columns";
import type { Mint } from "@/lib/api/mints";

export function MintsDataTable({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData?: Mint[];
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = useMints(undefined, initialData, initialDataUpdatedAt);
  const currentData = data ?? initialData ?? [];

  const table = useDataTableInstance({
    data: currentData,
    columns: mintColumns,
    getRowId: (row) => row.id,
  });

  if (isLoading && currentData.length === 0) {
    return (
      <div className="flex w-full flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-9 w-28" />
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

  if (error && currentData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-lg border p-8">
        <p className="text-muted-foreground text-sm">Failed to load mints. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Mint History</h2>
          <p className="text-muted-foreground text-sm">View and manage your mint transactions</p>
        </div>
        <DataTableViewOptions table={table} />
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTableNew table={table} columns={mintColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
