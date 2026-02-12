import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { CheckCircle2, Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import type { CompletedWithdrawal } from "@/lib/api/withdrawals";

export const completedWithdrawalColumns: ColumnDef<CompletedWithdrawal>[] = [
  {
    accessorKey: "id",
    header: ({ column }) => <DataTableColumnHeader column={column} title="ID" />,
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">{row.original.id}</span>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "cryptoAmount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" className="text-right" />
    ),
    cell: ({ row }) => {
      const amount =
        typeof row.original.cryptoAmount === "string"
          ? parseFloat(row.original.cryptoAmount)
          : row.original.cryptoAmount;
      return (
        <div className="text-right font-medium tabular-nums">
          {formatCurrency(amount, { currency: "sGHS" })}
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "fiatAmount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Received" className="text-right" />
    ),
    cell: ({ row }) => {
      if (row.original.fiatAmount == null)
        return <span className="text-muted-foreground text-sm">—</span>;
      return (
        <div className="text-right font-medium tabular-nums">
          {formatCurrency(row.original.fiatAmount, { currency: "GHS" })}
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "fiatAccount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Account" />,
    cell: ({ row }) => {
      const acc = row.original.fiatAccount;
      if (!acc) return <span className="text-muted-foreground text-sm">—</span>;
      return (
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">{acc.accountName}</span>
          <span className="text-xs text-muted-foreground">
            {acc.provider} • {acc.type}
          </span>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: () => (
      <Badge variant="default" className="gap-1.5 bg-green-600 hover:bg-green-700">
        <CheckCircle2 className="size-3" />
        Completed
      </Badge>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "completedAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Completed" />,
    cell: ({ row }) => {
      try {
        return (
          <span className="text-sm">
            {format(new Date(row.original.completedAt), "MMM d, yyyy")}
          </span>
        );
      } catch {
        return <span className="text-muted-foreground text-sm">—</span>;
      }
    },
    enableSorting: true,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <Button asChild variant="outline" size="sm" className="gap-2">
        <Link href={`/platform/withdrawals/completed/${row.original.id}`}>
          <Eye className="size-4" />
          View details
        </Link>
      </Button>
    ),
    enableSorting: false,
  },
];
