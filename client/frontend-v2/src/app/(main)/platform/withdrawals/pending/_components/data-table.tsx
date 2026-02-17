"use client";

import { usePendingWithdrawals } from "@/hooks/use-pending-withdrawals";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { Skeleton } from "@/components/ui/skeleton";
import { pendingWithdrawalColumns } from "./columns";
import type { PendingWithdrawal } from "@/lib/api/withdrawals";

export function PendingWithdrawalsDataTable({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData?: PendingWithdrawal[];
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = usePendingWithdrawals(
    initialData,
    initialDataUpdatedAt
  );
  const currentData = data ?? initialData ?? [];

  const table = useDataTableInstance({
    data: currentData,
    columns: pendingWithdrawalColumns,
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
          Failed to load pending withdrawals. Please try again.
        </p>
      </div>
    );
  }

  if (currentData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-8">
        <p className="text-muted-foreground text-sm">You have no pending withdrawals.</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Pending Withdrawals</h2>
          <p className="text-muted-foreground text-sm">
            Withdrawals currently being processed. Use &quot;View details&quot; to see status and
            next steps.
          </p>
        </div>
        <DataTableViewOptions table={table} />
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTableNew table={table} columns={pendingWithdrawalColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
