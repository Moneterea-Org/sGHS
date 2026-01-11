import dynamic from "next/dynamic";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisVertical, ArrowDown, ArrowUp, Eye, Clock, CheckCircle, XCircle, Ban } from "lucide-react";
import { Transaction } from "@/types/transaction-history";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { format } from "date-fns";

// Dynamic import for dialog component (reduces initial bundle size)
const ViewTransactionDialog = dynamic(
  () => import("./view-transaction-dialog").then((mod) => ({ default: mod.ViewTransactionDialog })),
  {
    ssr: false, // Dialogs don't need SSR
  }
);

export const transactionColumns: ColumnDef<Transaction>[] = [
  {
    accessorKey: "reference",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Reference" />
    ),
    cell: ({ row }) => (
      <span className="text-sm font-mono">{row.original.reference}</span>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "type",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Type" />
    ),
    cell: ({ row }) => {
      const type = row.original.type;
      const isDeposit = type === "DEPOSIT";
      
      return (
        <Badge
          variant="secondary"
          className={`${
            isDeposit
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
          } px-2 py-1`}
        >
          {isDeposit ? (
            <ArrowDown className="h-3 w-3 mr-1" />
          ) : (
            <ArrowUp className="h-3 w-3 mr-1" />
          )}
          {type}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.type === value;
    },
  },
  {
    accessorKey: "amount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: ({ row }) => {
      const amount = parseFloat(row.original.amount);
      const type = row.original.type;
      const isDeposit = type === "DEPOSIT";
      
      return (
        <span className={`text-sm font-semibold ${isDeposit ? "text-green-600" : "text-red-600"}`}>
          {isDeposit ? "+" : "-"} {row.original.currency} {amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      );
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      return parseFloat(rowA.original.amount) - parseFloat(rowB.original.amount);
    },
  },
  {
    accessorKey: "balanceAfter",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Balance After" />
    ),
    cell: ({ row }) => {
      const balance = parseFloat(row.original.balanceAfter);
      return (
        <span className="text-sm font-medium">
          {row.original.currency} {balance.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      );
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      return parseFloat(rowA.original.balanceAfter) - parseFloat(rowB.original.balanceAfter);
    },
  },
  {
    accessorKey: "description",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Description" />
    ),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground max-w-[200px] truncate">
        {row.original.description}
      </span>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.original.status;
      return (
        <Badge
          className={`${
            status === "COMPLETED"
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : status === "PENDING"
              ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
              : status === "FAILED"
              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
          } px-2 py-1`}
        >
          {status === "COMPLETED" ? (
            <CheckCircle className="h-3 w-3 mr-1" />
          ) : status === "PENDING" ? (
            <Clock className="h-3 w-3 mr-1" />
          ) : status === "FAILED" ? (
            <XCircle className="h-3 w-3 mr-1" />
          ) : (
            <Ban className="h-3 w-3 mr-1" />
          )}
          {status}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.status === value;
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Date" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.original.createdAt);
      return (
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">
            {format(date, "MMM dd, yyyy HH:mm")}
          </span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const transaction = row.original;
      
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
            <ViewTransactionDialog transaction={transaction}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
            </ViewTransactionDialog>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
  },
];

