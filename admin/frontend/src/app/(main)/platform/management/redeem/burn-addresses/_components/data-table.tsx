"use client";

import * as React from "react";

import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { useBurnAddresses } from "@/hooks/use-burn-addresses";
import { BurnAddress } from "@/types/burn-addresses";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";

import { burnAddressColumns } from "./columns";
import { AddBurnWalletDialog } from "./add-burn-wallet-dialog";

export function DataTable({ data: initialData }: { data: BurnAddress[] }) {
  // Use the query hook for real-time updates
  const { data: queryData, isLoading } = useBurnAddresses();
  
  // Use query data if available, otherwise fall back to initialData
  const data = React.useMemo(() => {
    if (queryData?.burnAddresses) {
      return queryData.burnAddresses;
    }
    return initialData;
  }, [queryData, initialData]);

  const columns = burnAddressColumns;
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => `${row.chainId}-${row.address}`,
  });

  const [isDialogOpen, setIsDialogOpen] = React.useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <p className="text-sm text-muted-foreground">Loading burn addresses...</p>
      </div>
    );
  }

  return (
    <div className="w-full flex-col justify-start gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
        <AddBurnWalletDialog
          isDialogOpen={isDialogOpen}
          setIsDialogOpen={setIsDialogOpen}
        />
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

