"use client";

import * as React from "react";

import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { useRedeemFees } from "@/hooks/use-redeem-fees";
import { RedeemFee } from "@/types/redeem-fees";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";

import { redeemFeeColumns } from "./columns";
import { CreateRedeemFeeDialog } from "./create-redeem-fee-dialog";

export function DataTable({ data: initialData }: { data: RedeemFee[] }) {
  // Use the query hook for real-time updates
  const { data: queryData, isLoading } = useRedeemFees();
  
  // Use query data if available, otherwise fall back to initialData
  const data = React.useMemo(() => {
    return queryData ?? initialData;
  }, [queryData, initialData]);

  const columns = redeemFeeColumns;
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
  });

  const [isDialogOpen, setIsDialogOpen] = React.useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <p className="text-sm text-muted-foreground">Loading redeem fees...</p>
      </div>
    );
  }

  return (
    <div className="w-full flex-col justify-start gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
        <CreateRedeemFeeDialog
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

