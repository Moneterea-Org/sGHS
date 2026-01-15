"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { useFiatAccounts } from "@/hooks/use-fiat-accounts";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { AddFiatAccountDialog } from "./add-fiat-account-dialog";
import { fiatAccountColumns } from "./columns";
import type { FiatAccount } from "@/lib/api/fiat-accounts";

export function FiatAccountsDataTable({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData: FiatAccount[];
  initialDataUpdatedAt?: number;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data, error, isLoading } = useFiatAccounts(undefined, initialData, initialDataUpdatedAt);
  // Always prefer query data over initialData to ensure we see optimistic updates
  const currentData = data ?? initialData ?? [];

  const table = useDataTableInstance({
    data: currentData,
    columns: fiatAccountColumns,
    getRowId: (row) => row.id,
  });

  if (error && currentData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-lg border p-8">
        <p className="text-muted-foreground text-sm">Failed to load fiat accounts. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Fiat Accounts</h2>
          <p className="text-muted-foreground text-sm">Manage your bank and mobile money accounts</p>
        </div>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
          <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
            <Plus />
            <span className="hidden lg:inline">Add Account</span>
          </Button>
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTableNew table={table} columns={fiatAccountColumns} />
      </div>
      <DataTablePagination table={table} />
      <AddFiatAccountDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
