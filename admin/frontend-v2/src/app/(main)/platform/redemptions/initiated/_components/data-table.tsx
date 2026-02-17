"use client";

import { Search, Wallet } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { InitiatedRedemption } from "@/lib/api/redemptions";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { initiatedRedemptionColumns } from "./columns";

interface InitiatedRedemptionsDataTableProps {
  data: InitiatedRedemption[];
  isLoading: boolean;
  error?: Error | null;
}

function InitiatedRedemptionsTableSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-72" />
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

export function InitiatedRedemptionsDataTable({ data, isLoading, error }: InitiatedRedemptionsDataTableProps) {
  const table = useDataTableInstance({
    data,
    columns: initiatedRedemptionColumns,
    getRowId: (row) => row.id,
  });

  const userColumn = table.getColumn("user");

  if (isLoading && data.length === 0) {
    return <InitiatedRedemptionsTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>Unable to load initiated redemptions</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching initiated redemptions. Try again.</EmptyDescription>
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
          <EmptyTitle>No initiated redemptions</EmptyTitle>
          <EmptyDescription>All initiated redemptions have been processed.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Initiated Redemptions</h2>
          <p className="text-muted-foreground text-sm">
            Redemptions waiting for users to send sGHS tokens to the burn wallet.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search redemptions..."
              className="pl-8"
              value={(userColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => userColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={initiatedRedemptionColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
