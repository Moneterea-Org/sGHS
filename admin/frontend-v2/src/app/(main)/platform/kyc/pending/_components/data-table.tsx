"use client";
"use no memo";

import * as React from "react";
import { Search, ShieldCheck } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { PendingKycRecord } from "@/lib/api/kyc";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { pendingKycColumns } from "./columns";

interface PendingKycDataTableProps {
  data: PendingKycRecord[];
  isLoading: boolean;
  error?: Error | null;
}

function PendingKycTableSkeleton() {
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

export function PendingKycDataTable({ data: initialData, isLoading, error }: PendingKycDataTableProps) {
  // Use useState to create a stable data reference, matching the working dashboard pattern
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
    columns: pendingKycColumns,
    getRowId: (row) => row.id,
  });

  const applicantColumn = table.getColumn("applicant");

  if (isLoading && data.length === 0) {
    return <PendingKycTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldCheck />
          </EmptyMedia>
          <EmptyTitle>Unable to load pending KYC</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching pending KYC records. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldCheck />
          </EmptyMedia>
          <EmptyTitle>No pending KYC submissions</EmptyTitle>
          <EmptyDescription>Everything is up to date. New submissions will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Pending KYC</h2>
          <p className="text-muted-foreground text-sm">
            Review and prioritize standard and business verification submissions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search applicants..."
              className="pl-8"
              value={(applicantColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => applicantColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={pendingKycColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
