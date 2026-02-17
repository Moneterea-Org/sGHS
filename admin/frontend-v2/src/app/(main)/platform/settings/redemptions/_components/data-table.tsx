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
import type { FeeStructure } from "@/lib/api/fee-structures";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { feeStructureColumns } from "./columns";
import { AddFeeStructureDialog } from "./add-fee-structure-dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface FeeStructuresDataTableProps {
  data: FeeStructure[];
  isLoading: boolean;
  error?: Error | null;
}

function FeeStructuresTableSkeleton() {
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

export function FeeStructuresDataTable({ data: initialData, isLoading, error }: FeeStructuresDataTableProps) {
  // Stable data reference so the table & pagination react correctly to cache updates
  const [data, setData] = React.useState(() => initialData);
  const prevDataRef = React.useRef(initialData);

  // Update local data only when the incoming IDs actually change
  React.useEffect(() => {
    const prevIds = prevDataRef.current.map((d) => d.id).sort().join(",");
    const newIds = initialData.map((d) => d.id).sort().join(",");

    if (prevIds !== newIds) {
      setData(initialData);
      prevDataRef.current = initialData;
    }
  }, [initialData]);

  const table = useDataTableInstance({
    data,
    columns: feeStructureColumns,
    getRowId: (row) => row.id,
  });

  const versionColumn = table.getColumn("version");

  if (isLoading && data.length === 0) {
    return <FeeStructuresTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>Unable to load fee structures</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching fee structures. Try again.</EmptyDescription>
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
          <EmptyTitle>No fee structures</EmptyTitle>
          <EmptyDescription>Get started by creating a new fee structure.</EmptyDescription>
        </EmptyHeader>
        <AddFeeStructureDialog
          trigger={
            <Button variant="outline">
              <Plus className="mr-2 size-4" />
              Create Fee Structure
            </Button>
          }
        />
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Fee Structures</h2>
          <p className="text-muted-foreground text-sm">Manage redemption fee structures and rates.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search structures..."
              className="pl-8"
              value={(versionColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => versionColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
          <AddFeeStructureDialog
            trigger={
              <Button variant="outline" size="sm">
                <Plus className="mr-2 size-4" />
                <span className="hidden lg:inline">Create Fee Structure</span>
              </Button>
            }
          />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={feeStructureColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
