import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisVertical, User, Wallet, Eye, XCircle, AlertCircle, CheckCircle } from "lucide-react";
import { FailedRedemption } from "@/services/failed-redemptions.service";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ViewFailedRedemptionDialog } from "./view-failed-redemption-dialog";
import { RefundRedemptionDialog } from "./refund-redemption-dialog";
import { ConfirmFailedRedemptionDialog } from "./confirm-failed-redemption-dialog";
import { format } from "date-fns";

export const failedRedemptionColumns: ColumnDef<FailedRedemption>[] = [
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
      const wallet = row.original.wallet || (row.original as any).fromWallet;
      const address = wallet?.address || "Unknown";
      if (!address || address === "Unknown") {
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
          <span className="text-sm font-mono">{address.slice(0, 8)}...{address.slice(-6)}</span>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "failureReason",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Failure Reason" />
    ),
    cell: ({ row }) => {
      const reason = row.original.failureReason || "Unknown error";
      return (
        <div className="flex items-center gap-2 max-w-[300px]">
          <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
          <span className="text-sm text-muted-foreground truncate" title={reason}>
            {reason}
          </span>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "failedAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Failed At" />
    ),
    cell: ({ row }) => {
      const failedAt = row.original.failedAt;
      if (!failedAt) return <span className="text-sm text-muted-foreground">-</span>;
      return (
        <span className="text-sm text-muted-foreground">
          {format(new Date(failedAt), "MMM dd, yyyy HH:mm")}
        </span>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "tokensRefunded",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Refund Status" />
    ),
    cell: ({ row }) => {
      const metadata = row.original.metadata || {};
      const tokensRefunded = metadata.tokensRefunded === true;
      return (
        <Badge variant={tokensRefunded ? "default" : "destructive"}>
          {tokensRefunded ? "Refunded" : "Not Refunded"}
        </Badge>
      );
    },
    enableSorting: false,
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const redemption = row.original;
      const metadata = redemption.metadata || {};
      const tokensRefunded = metadata.tokensRefunded === true;
      // Check if burn already happened (can't retry if burn succeeded)
      const burnAlreadyHappened = !!redemption.burnTxHash;

      return (
        <div className="flex items-center gap-2">
          <ViewFailedRedemptionDialog redemption={redemption}>
            <Button variant="ghost" size="sm">
              <Eye className="h-4 w-4" />
            </Button>
          </ViewFailedRedemptionDialog>

          {/* Show Confirm button if burn didn't happen yet (user claims they sent tokens) */}
          {!burnAlreadyHappened && (
            <ConfirmFailedRedemptionDialog redemption={redemption}>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-950"
              >
                <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                Confirm
              </Button>
            </ConfirmFailedRedemptionDialog>
          )}

          {/* Show Refund button if tokens weren't refunded yet */}
          {!tokensRefunded && !burnAlreadyHappened && (
            <RefundRedemptionDialog redemption={redemption}>
              <Button variant="default" size="sm">
                Refund
              </Button>
            </RefundRedemptionDialog>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <ViewFailedRedemptionDialog redemption={redemption}>
                  <div className="flex items-center gap-2 cursor-pointer">
                    <Eye className="h-4 w-4" />
                    View Details
                  </div>
                </ViewFailedRedemptionDialog>
              </DropdownMenuItem>
              {!burnAlreadyHappened && (
                <DropdownMenuItem asChild>
                  <ConfirmFailedRedemptionDialog redemption={redemption}>
                    <div className="flex items-center gap-2 cursor-pointer">
                      <CheckCircle className="h-4 w-4" />
                      Confirm Transaction
                    </div>
                  </ConfirmFailedRedemptionDialog>
                </DropdownMenuItem>
              )}
              {!tokensRefunded && !burnAlreadyHappened && (
                <DropdownMenuItem asChild>
                  <RefundRedemptionDialog redemption={redemption}>
                    <div className="flex items-center gap-2 cursor-pointer">
                      <XCircle className="h-4 w-4" />
                      Refund Tokens
                    </div>
                  </RefundRedemptionDialog>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];

