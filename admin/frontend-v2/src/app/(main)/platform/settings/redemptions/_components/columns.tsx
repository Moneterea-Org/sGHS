"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { CheckCircle2, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { FeeStructure } from "@/lib/api/fee-structures";
import { FeeStructureActionsCell } from "./fee-structure-actions-cell";

export const feeStructureColumns: ColumnDef<FeeStructure>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "version",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Version" />,
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-2">
          <span className="font-medium">{row.original.version}</span>
          {row.original.isActive && (
            <Badge variant="default" className="text-xs">
              Active
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "processingFeeRate",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fee Rate" />,
    cell: ({ row }) => {
      const rate = typeof row.original.processingFeeRate === "string" 
        ? parseFloat(row.original.processingFeeRate) 
        : row.original.processingFeeRate;
      const percentage = (isNaN(rate) ? 0 : rate * 100).toFixed(2);
      return <span className="font-medium">{percentage}%</span>;
    },
  },
  {
    accessorKey: "minimumFee",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Min Fee" />,
    cell: ({ row }) => {
      const minFee = typeof row.original.minimumFee === "string" 
        ? parseFloat(row.original.minimumFee) 
        : row.original.minimumFee;
      return <span className="font-mono text-sm">{(isNaN(minFee) ? 0 : minFee).toFixed(2)} GHS</span>;
    },
  },
  {
    accessorKey: "maximumFee",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Max Fee" />,
    cell: ({ row }) => {
      const maxFee = typeof row.original.maximumFee === "string" 
        ? parseFloat(row.original.maximumFee) 
        : row.original.maximumFee;
      return <span className="font-mono text-sm">{(isNaN(maxFee) ? 0 : maxFee).toFixed(2)} GHS</span>;
    },
  },
  {
    accessorKey: "isActive",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => {
      const isActive = row.original.isActive;
      return (
        <Badge variant={isActive ? "default" : "secondary"} className="capitalize">
          {isActive ? (
            <>
              <CheckCircle2 className="mr-1 size-3" />
              Active
            </>
          ) : (
            <>
              <XCircle className="mr-1 size-3" />
              Inactive
            </>
          )}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: "effectiveFrom",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Effective From" />,
    cell: ({ row }) => {
      return (
        <span className="text-muted-foreground text-sm">
          {format(new Date(row.original.effectiveFrom), "MMM d, yyyy")}
        </span>
      );
    },
  },
  {
    accessorKey: "effectiveUntil",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Effective Until" />,
    cell: ({ row }) => {
      const until = row.original.effectiveUntil;
      return until ? (
        <span className="text-muted-foreground text-sm">{format(new Date(until), "MMM d, yyyy")}</span>
      ) : (
        <span className="text-muted-foreground text-sm">—</span>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => {
      return (
        <span className="text-muted-foreground text-sm">
          {format(new Date(row.original.createdAt), "MMM d, yyyy")}
        </span>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <FeeStructureActionsCell feeStructure={row.original} />,
    enableSorting: false,
  },
];
