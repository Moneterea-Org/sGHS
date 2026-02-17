"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Building2, Smartphone } from "lucide-react";
import { format } from "date-fns";

import { PaymentAccountActionsCell } from "./payment-account-actions-cell";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { PaymentAccount } from "@/lib/api/payment-accounts";

export const paymentAccountColumns: ColumnDef<PaymentAccount>[] = [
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
    accessorKey: "provider",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Provider" />, 
    cell: ({ row }) => {
      const account = row.original;
      return (
        <div className="flex items-center gap-2">
          {account.type === "BANK_TRANSFER" ? (
            <Building2 className="text-muted-foreground size-4" />
          ) : (
            <Smartphone className="text-muted-foreground size-4" />
          )}
          <div className="flex flex-col">
            <span className="font-medium">{account.provider}</span>
            <span className="text-muted-foreground text-xs">{account.accountName}</span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "type",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Type" />, 
    cell: ({ row }) => {
      const type = row.original.type;
      return (
        <Badge variant="outline" className="capitalize">
          {type === "BANK_TRANSFER" ? (
            <>
              <Building2 className="mr-1 size-3" />
              Bank
            </>
          ) : (
            <>
              <Smartphone className="mr-1 size-3" />
              Mobile Money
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
    accessorKey: "accountNumber",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Account Number" />,
    cell: ({ row }) => {
      return (
        <div className="font-mono text-sm">
          {row.original.accountNumber}
        </div>
      );
    },
  },
  {
    accessorKey: "currency",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Currency" />,
    cell: ({ row }) => {
      return <Badge variant="secondary">{row.original.currency}</Badge>;
    },
  },
  {
    accessorKey: "isActive",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />, 
    cell: ({ row }) => {
      const isActive = row.original.isActive;
      return (
        <Badge variant={isActive ? "default" : "secondary"} className="capitalize">
          {isActive ? "Active" : "Inactive"}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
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
    cell: ({ row }) => <PaymentAccountActionsCell account={row.original} />,
    enableSorting: false,
  },
];
