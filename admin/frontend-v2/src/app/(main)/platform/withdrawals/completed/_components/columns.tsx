"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { formatCurrency } from "@/lib/utils";
import type { CompletedRedemption } from "@/lib/api/redemptions";

import { CompletedRedemptionActionsCell } from "./completed-redemption-actions-cell";

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export const completedRedemptionColumns: ColumnDef<CompletedRedemption>[] = [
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
    id: "user",
    accessorFn: (row) => `${row.user?.name ?? ""} ${row.user?.email ?? ""}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="User" />,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium">{row.original.user?.name ?? "Unknown"}</span>
        <span className="text-xs text-muted-foreground">{row.original.user?.email ?? "-"}</span>
      </div>
    ),
  },
  {
    accessorKey: "cryptoAmount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="sGHS" />,
    cell: ({ row }) => (
      <span className="text-sm font-medium">{formatSghs(row.original.cryptoAmount)} sGHS</span>
    ),
  },
  {
    accessorKey: "fiatAmount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fiat" />,
    cell: ({ row }) => (
      <span className="text-sm font-medium">
        {formatCurrency(row.original.fiatAmount, { currency: row.original.currency })}
      </span>
    ),
  },
  {
    accessorKey: "redeemMethod",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Method" />,
    cell: ({ row }) => (
      <Badge variant="outline" className="px-2 text-xs font-medium capitalize">
        {row.original.redeemMethod?.replace(/_/g, " ").toLowerCase() ?? "manual"}
      </Badge>
    ),
  },
  {
    id: "account",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Account" />,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          {row.original.toAccount?.provider ?? "Manual"}
        </span>
        <span className="text-xs text-muted-foreground">
          {row.original.toAccount?.accountNumber ?? "-"}
        </span>
      </div>
    ),
  },
  {
    id: "payoutReference",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Payout Ref" />,
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground font-mono">
        {row.original.payoutReference ?? "-"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge variant="outline" className="px-2 text-xs font-medium text-green-600 border-green-500/30">
        {row.original.status ?? "COMPLETED"}
      </Badge>
    ),
  },
  {
    id: "completedAt",
    accessorKey: "completedAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Paid at" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {formatDate(row.original.completedAt ?? row.original.createdAt)}
      </span>
    ),
  },
  {
    id: "actions",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Actions" />,
    cell: ({ row }) => <CompletedRedemptionActionsCell redemption={row.original} />,
    enableSorting: false,
  },
];

