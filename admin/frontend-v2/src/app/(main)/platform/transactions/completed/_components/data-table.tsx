"use client";
"use no memo";

import * as React from "react";
import { Search, Wallet } from "lucide-react";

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
import type { CompletedDeposit } from "@/lib/api/fiat-transactions";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { completedDepositColumns } from "./columns";

interface CompletedDepositsDataTableProps {
  data: CompletedDeposit[];
  isLoading: boolean;
  error?: Error | null;
}

function CompletedDepositsTableSkeleton() {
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

export function CompletedDepositsDataTable({ data: initialData, isLoading, error }: CompletedDepositsDataTableProps) {
  // Use useState to create a stable data reference, matching the working roles table pattern
  const [data, setData] = React.useState(() => initialData);
  const prevDataRef = React.useRef(initialData);
  
  // Update data when initialData actually changes (different IDs)
  React.useEffect(() => {
    const prevIds = prevDataRef.current.map(d => d.id).sort().join(',');
    const newIds = initialData.map(d => d.id).sort().join(',');
    
    if (prevIds !== newIds) {
      setData(initialData);
      prevDataRef.current = initialData;
    }
  }, [initialData]);
  
  const table = useDataTableInstance({
    data,
    columns: completedDepositColumns,
    getRowId: (row) => row.id,
  });

  const userColumn = table.getColumn("user");

  if (isLoading && data.length === 0) {
    return <CompletedDepositsTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>Unable to load completed deposits</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching completed deposits. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>No completed deposits</EmptyTitle>
          <EmptyDescription>Completed deposits will appear here once transactions are confirmed.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Completed Deposits</h2>
          <p className="text-muted-foreground text-sm">View confirmed fiat deposits that have been credited to user balances.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search deposits..."
              className="pl-8"
              value={(userColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => userColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={completedDepositColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
