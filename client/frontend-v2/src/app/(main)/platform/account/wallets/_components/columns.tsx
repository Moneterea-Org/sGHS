import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { Wallet } from "@/lib/api/wallets";
import { TableCellViewer } from "./table-cell-viewer";
import { WalletActionsCell } from "./wallet-actions-cell";

function formatAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export const walletColumns: ColumnDef<Wallet>[] = [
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
    accessorKey: "address",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Address" />,
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />;
    },
  },
  {
    accessorKey: "label",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Label" />,
    cell: ({ row }) => {
      return row.original.label ? (
        <span className="text-sm">{row.original.label}</span>
      ) : (
        <span className="text-muted-foreground text-sm">—</span>
      );
    },
  },
  {
    accessorKey: "preferredChainId",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Chain" />,
    cell: ({ row }) => <span className="font-mono text-sm">{row.original.preferredChainId}</span>,
  },
  {
    accessorKey: "isVerified",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge
        variant={row.original.isVerified ? "default" : "secondary"}
        className="flex items-center gap-1.5 px-2"
      >
        {row.original.isVerified ? (
          <>
            <CheckCircle2 className="size-3" />
            Verified
          </>
        ) : (
          <>
            <XCircle className="size-3" />
            Unverified
          </>
        )}
      </Badge>
    ),
  },
  {
    accessorKey: "isDefault",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Default" />,
    cell: ({ row }) => {
      if (row.original.isDefault) {
        return (
          <Badge variant="outline" className="px-2">
            Default
          </Badge>
        );
      }
      return <span className="text-muted-foreground text-sm">—</span>;
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => {
      try {
        return (
          <span className="text-sm text-muted-foreground">
            {format(new Date(row.original.createdAt), "MMM d, yyyy")}
          </span>
        );
      } catch {
        return <span className="text-sm text-muted-foreground">—</span>;
      }
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <WalletActionsCell wallet={row.original} />,
    enableSorting: false,
  },
];

