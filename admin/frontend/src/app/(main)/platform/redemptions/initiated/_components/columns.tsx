import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisVertical, User, Building2, CreditCard, Eye, Clock, Wallet, Search } from "lucide-react";
import { PendingRedemption } from "@/types/pending-redemptions";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ViewRedemptionDialog } from "../../pending/_components/view-redemption-dialog";
import { CheckTransactionDialog } from "../../pending/_components/check-transaction-dialog";
import { useForceCheckRedemption } from "@/hooks/use-pending-redemptions";
import { format } from "date-fns";
import { RefreshCw } from "lucide-react";

export const initiatedRedemptionColumns: ColumnDef<PendingRedemption>[] = [
  {
    accessorKey: "user",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="User" />
    ),
    cell: ({ row }) => {
      const user = row.original.user;
      if (!user) {
        return (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Unknown User</span>
          </div>
        );
      }
      return (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">
              {user.firstName || ""} {user.lastName || ""}
            </span>
            <span className="text-xs text-muted-foreground">{user.email || "No email"}</span>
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
      <DataTableColumnHeader column={column} title="From Wallet" />
    ),
    cell: ({ row }) => {
      const wallet = row.original.wallet;
      if (!wallet || !wallet.address) {
        return (
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Unknown</span>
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
    accessorKey: "chainId",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Chain" />
    ),
    cell: ({ row }) => {
      const chainId = row.original.chainId;
      return (
        <Badge variant="outline" className="font-mono">
          {chainId}
        </Badge>
      );
    },
    enableSorting: true,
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
      if (!fiatAccount) {
        return (
          <div className="flex flex-col">
            <span className="text-sm text-muted-foreground">Unknown Account</span>
          </div>
        );
      }
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{fiatAccount.accountName || "Unknown"}</span>
          <span className="text-xs text-muted-foreground font-mono">
            {fiatAccount.accountNumber || "N/A"}
          </span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Initiated At" />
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
          className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 px-2 py-1"
        >
          <Search className="h-3 w-3 mr-1" />
          AWAITING_SGHS
        </Badge>
      );
    },
    enableSorting: true,
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const redemption = row.original;
      
      return (
        <div className="flex items-center gap-2">
          {/* Check Transaction button - primary action for initiated redemptions */}
          <CheckTransactionDialog redemption={redemption}>
            <Button
              variant="default"
              size="sm"
              className="h-8 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Search className="mr-1.5 h-3.5 w-3.5" />
              Check Transaction
            </Button>
          </CheckTransactionDialog>
          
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

