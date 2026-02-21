"use client";

import { useCompletedWithdrawals } from "@/hooks/use-completed-withdrawals";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { Skeleton } from "@/components/ui/skeleton";
import { completedWithdrawalColumns } from "./columns";
import type { CompletedWithdrawal } from "@/lib/api/withdrawals";

export function CompletedWithdrawalsDataTable({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData?: CompletedWithdrawal[];
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = useCompletedWithdrawals(
    initialData,
    initialDataUpdatedAt
  );
  const currentData = data ?? initialData ?? [];

  const table = useDataTableInstance({
    data: currentData,
    columns: completedWithdrawalColumns,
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
        <p className="text-muted-foreground text-sm">
          Failed to load completed withdrawals. Please try again.
        </p>
      </div>
    );
  }

  if (currentData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-8">
        <p className="text-muted-foreground text-sm">
          You have no completed withdrawals yet.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Completed Withdrawals</h2>
          <p className="text-muted-foreground text-sm">
            Past withdrawals that have been successfully completed. Use &quot;View details&quot; to
            see the full record.
          </p>
        </div>
        <DataTableViewOptions table={table} />
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTableNew table={table} columns={completedWithdrawalColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
