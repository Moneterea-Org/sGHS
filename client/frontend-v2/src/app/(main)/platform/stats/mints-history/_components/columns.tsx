import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, Clock, XCircle, Ban } from "lucide-react";
import type { z } from "zod";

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
import { EllipsisVertical } from "lucide-react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import type { sectionSchema } from "./schema";
import { TableCellViewer } from "./table-cell-viewer";

const statusConfig = {
  PENDING: { icon: Clock, variant: "secondary" as const, label: "Pending" },
  COMPLETED: { icon: CheckCircle2, variant: "default" as const, label: "Completed" },
  FAILED: { icon: XCircle, variant: "destructive" as const, label: "Failed" },
  CANCELLED: { icon: Ban, variant: "outline" as const, label: "Cancelled" },
} as const;

export const mintColumns: ColumnDef<z.infer<typeof sectionSchema>>[] = [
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
    accessorKey: "reference",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Reference" />,
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />;
    },
    enableSorting: true,
  },
  {
    accessorKey: "amount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" className="text-right" />,
    cell: ({ row }) => {
      const amount = typeof row.original.amount === "string" ? parseFloat(row.original.amount) : row.original.amount;
      return (
        <div className="text-right font-medium tabular-nums">
          {formatCurrency(amount, { currency: row.original.currency })}
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "metadata",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Details" />,
    cell: ({ row }) => {
      const metadata = row.original.metadata;
      if (!metadata) return <span className="text-muted-foreground text-sm">—</span>;
      
      return (
        <div className="flex flex-col gap-1">
          {metadata.chainId && (
            <span className="text-xs text-muted-foreground">Chain: {metadata.chainId}</span>
          )}
          {metadata.transactionHash && (
            <span className="text-xs font-mono text-muted-foreground truncate max-w-[200px]">
              {metadata.transactionHash.slice(0, 10)}...{metadata.transactionHash.slice(-8)}
            </span>
          )}
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => {
      const status = row.original.status;
      const config = statusConfig[status] || statusConfig.PENDING;
      const Icon = config.icon;

      return (
        <Badge variant={config.variant} className="gap-1.5">
          <Icon className="size-3" />
          {config.label}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => {
      try {
        const date = new Date(row.original.createdAt);
        return <div className="text-sm">{format(date, "MMM d, yyyy")}</div>;
      } catch {
        return <span className="text-muted-foreground text-sm">—</span>;
      }
    },
    enableSorting: true,
  },
  {
    id: "actions",
    cell: () => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
            <EllipsisVertical />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-32">
          <DropdownMenuItem>View Details</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive">Cancel</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    enableSorting: false,
  },
];

