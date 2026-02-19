import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, Clock, XCircle, Ban, Flame, ExternalLink } from "lucide-react";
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
  AWAITING_SGHS: { icon: Clock, variant: "secondary" as const, label: "Awaiting sGHS" },
  SGHS_RECEIVED: { icon: CheckCircle2, variant: "default" as const, label: "sGHS Received" },
  APPROVED: { icon: CheckCircle2, variant: "default" as const, label: "Approved" },
  BURNING: { icon: Flame, variant: "secondary" as const, label: "Burning" },
  BURNED: { icon: Flame, variant: "default" as const, label: "Burned" },
  PAYOUT_INITIATED: { icon: Clock, variant: "secondary" as const, label: "Payout Initiated" },
  COMPLETED: { icon: CheckCircle2, variant: "default" as const, label: "Completed" },
  FAILED: { icon: XCircle, variant: "destructive" as const, label: "Failed" },
  REJECTED: { icon: XCircle, variant: "destructive" as const, label: "Rejected" },
  CANCELLED: { icon: Ban, variant: "outline" as const, label: "Cancelled" },
} as const;

function ActionsCell({ item }: { item: z.infer<typeof sectionSchema> }) {
  const isAwaiting = item.status === "AWAITING_SGHS";
  
  const handleContinue = () => {
    window.location.href = `/platform/redeem/success?redemptionId=${item.id}`;
  };

  const handleViewDetails = () => {
    window.location.href = `/platform/stats/redemptions-history/${item.id}`;
  };

  const handleCancel = async () => {
    if (confirm("Are you sure you want to cancel this redemption?")) {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/transactions/redeem/redemptions/${item.id}/cancel`, {
          method: 'POST',
          credentials: 'include',
        });
        if (response.ok) {
          window.location.reload();
        } else {
          alert('Failed to cancel redemption');
        }
      } catch {
        alert('Failed to cancel redemption');
      }
    }
  };
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
          <EllipsisVertical />
          <span className="sr-only">Open menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {isAwaiting && (
          <>
            <DropdownMenuItem 
              onClick={handleContinue}
              className="text-amber-600 dark:text-amber-400"
            >
              <ExternalLink className="mr-2 size-4" />
              Continue Redemption
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onClick={handleViewDetails}>
          View Details
        </DropdownMenuItem>
        {isAwaiting && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleCancel} className="text-destructive">
              Cancel Redemption
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const redemptionColumns: ColumnDef<z.infer<typeof sectionSchema>>[] = [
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
    accessorKey: "id",
    header: ({ column }) => <DataTableColumnHeader column={column} title="ID" />,
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />;
    },
    enableSorting: true,
  },
  {
    accessorKey: "cryptoAmount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" className="text-right" />,
    cell: ({ row }) => {
      const amount = typeof row.original.cryptoAmount === "string" ? parseFloat(row.original.cryptoAmount) : row.original.cryptoAmount;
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
    header: ({ column }) => <DataTableColumnHeader column={column} title="You'll Receive" className="text-right" />,
    cell: ({ row }) => {
      if (!row.original.fiatAmount) return <span className="text-muted-foreground text-sm">—</span>;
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
      if (!row.original.fiatAccount) return <span className="text-muted-foreground text-sm">—</span>;
      return (
        <div className="flex flex-col gap-1">
          <span className="font-medium">{row.original.fiatAccount.accountName}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.fiatAccount.provider} • {row.original.fiatAccount.type}
          </span>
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
      const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.AWAITING_SGHS;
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
    cell: ({ row }) => <ActionsCell item={row.original} />,
    enableSorting: false,
  },
];

