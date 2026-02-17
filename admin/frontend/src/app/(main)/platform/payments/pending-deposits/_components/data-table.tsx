"use client";

import * as React from "react";

import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { usePendingDeposits } from "@/hooks/use-pending-deposits";
import { PendingDeposit } from "@/types/pending-deposits";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";

import { pendingDepositColumns } from "./columns";

export function DataTable({ data: initialData }: { data: PendingDeposit[] }) {
  // Use the query hook for real-time updates
  const { data: queryData, isLoading } = usePendingDeposits(initialData);
  
  // Use query data if available, otherwise fall back to initialData
  const data = React.useMemo(() => {
    return queryData ?? initialData ?? [];
  }, [queryData, initialData]);

  const columns = pendingDepositColumns;
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });

  return (
    <div className="w-full flex-col justify-start gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="relative flex flex-col gap-4 overflow-auto mt-4">
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={table} columns={columns} />
        </div>
        <DataTablePagination table={table} />
      </div>
    </div>
  );
}

