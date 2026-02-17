"use client";

import { Banknote, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { CompletedPayout } from "@/lib/api/payouts";
import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { completedPayoutColumns } from "./columns";

interface CompletedPayoutsDataTableProps { data: CompletedPayout[]; isLoading: boolean; error?: Error | null; }

function TableSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2"><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-72" /></div>
        <div className="flex items-center gap-2"><Skeleton className="h-9 w-48" /><Skeleton className="h-9 w-24" /></div>
      </div>
      <div className="overflow-hidden rounded-lg border"><div className="space-y-2 p-4">{[1,2,3,4,5].map((i) => <Skeleton key={i} className="h-5 w-full" />)}</div></div>
    </div>
  );
}

export function CompletedPayoutsDataTable({ data, isLoading, error }: CompletedPayoutsDataTableProps) {
  const table = useDataTableInstance({ data, columns: completedPayoutColumns, getRowId: (row) => row.id });
  const userColumn = table.getColumn("user");
  if (isLoading && data.length === 0) return <TableSkeleton />;
  if (error && data.length === 0) return (<Empty className="min-h-[320px]"><EmptyHeader><EmptyMedia variant="icon"><Banknote /></EmptyMedia><EmptyTitle>Unable to load completed payouts</EmptyTitle><EmptyDescription>Try again.</EmptyDescription></EmptyHeader></Empty>);
  if (data.length === 0) return (<Empty className="min-h-[320px]"><EmptyHeader><EmptyMedia variant="icon"><Banknote /></EmptyMedia><EmptyTitle>No completed payouts</EmptyTitle><EmptyDescription>No completed payouts yet.</EmptyDescription></EmptyHeader></Empty>);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-2xl font-semibold">Completed Payouts</h2><p className="text-muted-foreground text-sm">Successfully processed payouts.</p></div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input placeholder="Search..." className="pl-8" value={(userColumn?.getFilterValue() as string) ?? ""} onChange={(e) => userColumn?.setFilterValue(e.target.value)} />
          </div>
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border"><DataTable table={table} columns={completedPayoutColumns} /></div>
      <DataTablePagination table={table} />
    </div>
  );
}
