import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, EllipsisVertical, XCircle, MoreHorizontal } from "lucide-react";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { FiatAccount } from "@/lib/api/fiat-accounts";
import { TableCellViewer } from "./table-cell-viewer";

export const fiatAccountColumns: ColumnDef<FiatAccount>[] = [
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
    accessorKey: "accountName",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Account Name" />,
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />;
    },
  },
  {
    accessorKey: "accountNumber",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Account Number" />,
    cell: ({ row }) => {
      return <span className="font-mono text-sm">{row.original.accountNumber}</span>;
    },
  },
  {
    accessorKey: "type",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Type" />,
    cell: ({ row }) => (
      <Badge variant="outline" className="px-2">
        {row.original.type === "BANK" ? "Bank" : row.original.type === "MOMO" ? "Mobile Money" : row.original.type}
      </Badge>
    ),
  },
  {
    accessorKey: "provider",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Provider" />,
    cell: ({ row }) => <span className="text-sm">{row.original.provider}</span>,
  },
  {
    accessorKey: "currency",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Currency" />,
    cell: ({ row }) => <span className="font-medium">{row.original.currency}</span>,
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
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
              <MoreHorizontal />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {!row.original.isDefault && <DropdownMenuItem>Set as Default</DropdownMenuItem>}
            <DropdownMenuItem>
              {row.original.isActive ? "Disable" : "Enable"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
    enableSorting: false,
  },
];
