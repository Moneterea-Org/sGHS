import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisVertical, User, Building2, CreditCard, Eye, CheckCircle, XCircle, Clock, Wallet, Search } from "lucide-react";
import { PendingRedemption } from "@/types/pending-redemptions";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ViewRedemptionDialog } from "./view-redemption-dialog";
import { ConfirmRedemptionDialog } from "./approve-redemption-dialog";
import { RejectRedemptionDialog } from "./reject-redemption-dialog";
import { CheckTransactionDialog } from "./check-transaction-dialog";
import { format } from "date-fns";

export const pendingRedemptionColumns: ColumnDef<PendingRedemption>[] = [
  {
    accessorKey: "user",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="User" />
    ),
    cell: ({ row }) => {
      const user = row.original.user;
      return (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">
              {user.firstName} {user.lastName}
            </span>
            <span className="text-xs text-muted-foreground">{user.email}</span>
          </div>
        </div>
      );
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      const nameA = `${rowA.original.user.firstName} ${rowA.original.user.lastName}`;
      const nameB = `${rowB.original.user.firstName} ${rowB.original.user.lastName}`;
      return nameA.localeCompare(nameB);
    },
  },
  {
    accessorKey: "cryptoAmount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="sGHS Amount" />
    ),
    cell: ({ row }) => {
      const cryptoAmount = parseFloat(row.original.cryptoAmount);
      return (
        <span className="text-sm font-semibold">
          {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS
        </span>
      );
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      return parseFloat(rowA.original.cryptoAmount) - parseFloat(rowB.original.cryptoAmount);
    },
  },
  {
    accessorKey: "fiatAmount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Fiat Amount" />
    ),
    cell: ({ row }) => {
      const fiatAmount = parseFloat(row.original.fiatAmount);
      return (
        <span className="text-sm font-semibold">
          {row.original.fiatCurrency} {fiatAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      );
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      return parseFloat(rowA.original.fiatAmount) - parseFloat(rowB.original.fiatAmount);
    },
  },
  {
    accessorKey: "wallet",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Wallet" />
    ),
    cell: ({ row }) => {
      // Handle both 'wallet' and 'fromWallet' field names for backward compatibility
      const wallet = row.original.wallet || (row.original as any).fromWallet;
      if (!wallet || !wallet.address) {
        return (
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">N/A</span>
          </div>
        );
      }
      return (
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-mono">{wallet.address.slice(0, 8)}...{wallet.address.slice(-6)}</span>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "redeemMethod",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Redeem Method" />
    ),
    cell: ({ row }) => {
      const redeemMethod = row.original.redeemMethod;
      const isBank = redeemMethod === "BANK_TRANSFER";
      
      return (
        <Badge
          variant="secondary"
          className={`${
            isBank
              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
              : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          } px-2 py-1`}
        >
          {isBank ? (
            <Building2 className="h-3 w-3 mr-1" />
          ) : (
            <CreditCard className="h-3 w-3 mr-1" />
          )}
          {redeemMethod === "BANK_TRANSFER" ? "Bank Transfer" : "Mobile Money"}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.redeemMethod === value;
    },
  },
  {
    accessorKey: "fiatAccount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Fiat Account" />
    ),
    cell: ({ row }) => {
      const fiatAccount = row.original.fiatAccount;
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{fiatAccount.accountName}</span>
          <span className="text-xs text-muted-foreground font-mono">
            {fiatAccount.accountNumber}
          </span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "fiatAccount.provider",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Provider" />
    ),
    cell: ({ row }) => (
      <span className="text-sm">{row.original.fiatAccount.provider}</span>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created At" />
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
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.original.status;
      return (
        <Badge
          className={`${
            status === "PENDING"
              ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
              : status === "COMPLETED"
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : status === "FAILED"
              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
          } px-2 py-1`}
        >
          {status === "PENDING" ? (
            <Clock className="h-3 w-3 mr-1" />
          ) : status === "COMPLETED" ? (
            <CheckCircle className="h-3 w-3 mr-1" />
          ) : (
            <XCircle className="h-3 w-3 mr-1" />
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
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const redemption = row.original;
      
      return (
        <div className="flex items-center gap-2">
          {/* Core action buttons - visible */}
          <ConfirmRedemptionDialog redemption={redemption}>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-950"
            >
              <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
              Confirm
            </Button>
          </ConfirmRedemptionDialog>
          <RejectRedemptionDialog redemption={redemption}>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
            >
              <XCircle className="mr-1.5 h-3.5 w-3.5" />
              Reject
            </Button>
          </RejectRedemptionDialog>
          
          {/* Additional actions - in dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
                size="icon"
              >
                <EllipsisVertical className="h-4 w-4" />
                <span className="sr-only">More actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <ViewRedemptionDialog redemption={redemption}>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  <Eye className="mr-2 h-4 w-4" />
                  View Details
                </DropdownMenuItem>
              </ViewRedemptionDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
    enableSorting: false,
  },
];

