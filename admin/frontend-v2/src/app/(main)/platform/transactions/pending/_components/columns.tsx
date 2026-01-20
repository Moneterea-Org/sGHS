"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { formatCurrency } from "@/lib/utils";
import type { PendingDeposit } from "@/lib/api/fiat-transactions";

import { PendingDepositActionsCell } from "./pending-deposit-actions-cell";
const statusStyles: Record<string, string> = {
  pending: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  approved: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  rejected: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

export const pendingDepositColumns: ColumnDef<PendingDeposit>[] = [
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
    accessorFn: (row) =>
      `${row.user?.name ?? ""} ${row.user?.email ?? ""} ${row.paymentReference ?? ""}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="User" />,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium">{row.original.user?.name ?? "Unknown"}</span>
        <span className="text-xs text-muted-foreground">{row.original.user?.email ?? "-"}</span>
      </div>
    ),
  },
  {
    accessorKey: "amount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" />,
    cell: ({ row }) => (
      <span className="text-sm font-medium">
        {formatCurrency(row.original.amount, { currency: row.original.currency })}
      </span>
    ),
  },
  {
    accessorKey: "paymentMethod",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Method" />,
    cell: ({ row }) => (
      <Badge variant="outline" className="px-2 text-xs font-medium capitalize">
        {row.original.paymentMethod?.replace(/_/g, " ") ?? "Manual"}
      </Badge>
    ),
  },
  {
    accessorKey: "paymentReference",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Reference" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {row.original.paymentReference ?? "-"}
      </span>
    ),
  },
  {
    id: "account",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Account" />,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          {row.original.fiatAccount?.provider ?? "Manual"}
        </span>
        <span className="text-xs text-muted-foreground">
          {row.original.fiatAccount?.accountNumber ?? "-"}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={`px-2 text-xs font-medium capitalize ${statusStyles[row.original.status?.toLowerCase()] ?? "border-muted-foreground/30 text-muted-foreground"}`}
      >
        {row.original.status?.toLowerCase() ?? "pending"}
      </Badge>
    ),
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">{formatDate(row.original.createdAt)}</span>
    ),
  },
  {
    id: "actions",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Actions" />,
    cell: ({ row }) => <PendingDepositActionsCell deposit={row.original} />,
    enableSorting: false,
  },
];
