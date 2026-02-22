"use client";
"use no memo";

import * as React from "react";
import { Search, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import type { RoleSummary } from "@/lib/api/roles";

import { DataTable } from "../../../../../../components/data-table/data-table";
import { DataTablePagination } from "../../../../../../components/data-table/data-table-pagination";
import { DataTableViewOptions } from "../../../../../../components/data-table/data-table-view-options";
import { RoleFormDialog } from "./role-form-dialog";
import { roleColumns } from "./columns";

interface RolesDataTableProps {
  data: RoleSummary[];
  isLoading: boolean;
  error?: Error | null;
}

function RolesTableSkeleton() {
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

export function RolesDataTable({ data: initialData, isLoading, error }: RolesDataTableProps) {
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
    columns: roleColumns,
    getRowId: (row) => row.id,
  });

  const nameColumn = table.getColumn("name");

  if (isLoading && data.length === 0) {
    return <RolesTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldCheck />
          </EmptyMedia>
          <EmptyTitle>Unable to load roles</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching role data. Try again.</EmptyDescription>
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
          <EmptyTitle>No roles yet</EmptyTitle>
          <EmptyDescription>Create a role to manage access and permissions.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <RoleFormDialog
            mode="create"
            trigger={
              <Button variant="outline">
                Create role
              </Button>
            }
          />
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Roles</h2>
          <p className="text-muted-foreground text-sm">Manage access tiers, responsibilities, and approvals.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search roles..."
              className="pl-8"
              value={(nameColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => nameColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
          <RoleFormDialog
            mode="create"
            trigger={
              <Button variant="outline" size="sm">
                Create role
              </Button>
            }
          />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={roleColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
