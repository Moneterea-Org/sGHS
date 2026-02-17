"use client";

import * as React from "react";

import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { Transaction } from "@/types/transaction-history";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";

import { transactionColumns } from "./columns";

export function DataTable({ data }: { data: Transaction[] }) {

  const columns = transactionColumns;
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      description: false, // Hide description column by default
    },
  });

  return (
    <div className="w-full flex-col justify-start gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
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

