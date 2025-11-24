import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisVertical, Eye, Copy } from "lucide-react";
import { RedeemFee } from "@/types/redeem-fees";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { toast } from "sonner";

export const redeemFeeColumns: ColumnDef<RedeemFee>[] = [
  {
    accessorKey: "version",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Version" />,
    cell: ({ row }) => {
      const version = row.getValue("version") as string;
      return (
        <div className="flex items-center gap-2">
          <code className="text-sm font-mono">{version}</code>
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
      const rate = parseFloat(row.getValue("processingFeeRate") as string);
      const percentage = (rate * 100).toFixed(2);
      return (
        <div className="flex flex-col">
          <span className="font-medium">{percentage}%</span>
          <span className="text-xs text-muted-foreground">Rate: {rate}</span>
        </div>
      );
    },
  },
  {
    id: "feeRange",
    header: "Fee Range",
    cell: ({ row }) => {
      const fee = row.original;
      return (
        <div className="flex flex-col">
          <span className="text-sm">
            Min: <span className="font-medium">{fee.minimumFee} GHS</span>
          </span>
          <span className="text-sm">
            Max: <span className="font-medium">{fee.maximumFee} GHS</span>
          </span>
        </div>
      );
    },
  },
  {
    id: "effectivePeriod",
    header: "Effective Period",
    cell: ({ row }) => {
      const fee = row.original;
      const effectiveFrom = new Date(fee.effectiveFrom).toLocaleDateString();
      const effectiveUntil = fee.effectiveUntil
        ? new Date(fee.effectiveUntil).toLocaleDateString()
        : "Ongoing";
      return (
        <div className="flex flex-col">
          <span className="text-sm">
            From: <span className="font-medium">{effectiveFrom}</span>
          </span>
          <span className="text-sm">
            Until: <span className="font-medium">{effectiveUntil}</span>
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "notes",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Notes" />,
    cell: ({ row }) => {
      const notes = row.getValue("notes") as string | null;
      return (
        <div className="max-w-[200px]">
          <p className="text-sm text-muted-foreground truncate">
            {notes || "—"}
          </p>
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => {
      const createdAt = new Date(row.getValue("createdAt") as string);
      return (
        <div className="flex flex-col">
          <span className="text-sm">{createdAt.toLocaleDateString()}</span>
          <span className="text-xs text-muted-foreground">
            {createdAt.toLocaleTimeString()}
          </span>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const fee = row.original;
      
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
              size="icon"
            >
              <EllipsisVertical />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => {
                navigator.clipboard.writeText(fee.id);
                toast.success("Fee ID copied to clipboard");
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy Fee ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                const feeDetails = JSON.stringify(fee, null, 2);
                navigator.clipboard.writeText(feeDetails);
                toast.success("Fee details copied to clipboard");
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy Details
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
  },
];

