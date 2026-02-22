"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { Checkbox } from "@/components/ui/checkbox";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { TierLimit } from "@/lib/api/tier-limits";
import { TierLimitActionsCell } from "./tier-limit-actions-cell";

const formatAmount = (value: number | string): string => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return isNaN(num) ? "0.00" : num.toFixed(2);
};

export const tierLimitColumns: ColumnDef<TierLimit>[] = [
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
    accessorKey: "tier",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Tier" />,
    cell: ({ row }) => {
      return <span className="font-medium">{row.original.tier.replace("TIER_", "Tier ")}</span>;
    },
  },
  {
    accessorKey: "minimumDeposit",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Min Deposit" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.minimumDeposit)} GHS</span>;
    },
  },
  {
    accessorKey: "singleMint",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Single Mint" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.singleMint)} GHS</span>;
    },
  },
  {
    accessorKey: "dailyMint",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Daily Mint" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.dailyMint)} GHS</span>;
    },
  },
  {
    accessorKey: "monthlyMint",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Monthly Mint" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.monthlyMint)} GHS</span>;
    },
  },
  {
    accessorKey: "singleRedemption",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Single Redemption" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.singleRedemption)} GHS</span>;
    },
  },
  {
    accessorKey: "dailyRedemption",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Daily Redemption" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.dailyRedemption)} GHS</span>;
    },
  },
  {
    accessorKey: "monthlyRedemption",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Monthly Redemption" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{formatAmount(row.original.monthlyRedemption)} GHS</span>;
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <TierLimitActionsCell tierLimit={row.original} />,
    enableSorting: false,
  },
];
