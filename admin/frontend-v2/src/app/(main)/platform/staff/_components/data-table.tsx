"use client";

import { Search, Users } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

import { DataTable } from "../../../../../components/data-table/data-table";
import { DataTablePagination } from "../../../../../components/data-table/data-table-pagination";
import { DataTableViewOptions } from "../../../../../components/data-table/data-table-view-options";
import { staffColumns } from "./columns";
import { InviteStaffDialog } from "./invite-staff-dialog";
import type { StaffListItem } from "@/lib/api/staff";

interface StaffDataTableProps {
  data: StaffListItem[];
  isLoading: boolean;
  error?: Error | null;
}

function StaffTableSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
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

export function StaffDataTable({ data, isLoading, error }: StaffDataTableProps) {
  const table = useDataTableInstance({
    data,
    columns: staffColumns,
    getRowId: (row) => row.id,
  });

  const nameColumn = table.getColumn("name");

  if (isLoading && data.length === 0) {
    return <StaffTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>Unable to load staff</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching staff data. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>No staff members yet</EmptyTitle>
          <EmptyDescription>Invite your first team member to get started.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <InviteStaffDialog triggerLabel="Invite staff" />
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Staff</h2>
          <p className="text-muted-foreground text-sm">Manage team access, roles, and permissions.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search staff..."
              className="pl-8"
              value={(nameColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => nameColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
          <InviteStaffDialog />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={staffColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
