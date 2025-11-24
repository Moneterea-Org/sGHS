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
import { EllipsisVertical, Building2, Smartphone, CreditCard, Pencil, Trash2, CircleCheck, Loader, Power } from "lucide-react";
import { PaymentAccount } from "@/types/payment-accounts";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { EditPaymentAccountDialog } from "./edit-payment-account-dialog";
import { DeletePaymentAccountDialog } from "./delete-payment-account-dialog";
import { ToggleStatusDialog } from "./toggle-status-dialog";

export const paymentAccountColumns: ColumnDef<PaymentAccount>[] = [
  {
    accessorKey: "type",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Type" />
    ),
    cell: ({ row }) => {
      const type = row.original.type;
      const isBankTransfer = type === "BANK_TRANSFER";
      
      return (
        <Badge
          variant="secondary"
          className={`${
            isBankTransfer
              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
              : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          } px-2 py-1`}
        >
          {isBankTransfer ? (
            <CreditCard className="h-3 w-3 mr-1" />
          ) : (
            <Smartphone className="h-3 w-3 mr-1" />
          )}
          {type === "BANK_TRANSFER" ? "Bank Transfer" : "Mobile Money"}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.type === value;
    },
  },
  {
    accessorKey: "provider",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Provider" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Building2 className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm">{row.original.provider}</span>
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "accountName",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Account Name" />
    ),
    cell: ({ row }) => (
      <span className="text-sm font-medium">{row.original.accountName}</span>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "accountNumber",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Account Number" />
    ),
    cell: ({ row }) => (
      <span className="text-sm font-mono">{row.original.accountNumber}</span>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "currency",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Currency" />
    ),
    cell: ({ row }) => (
      <Badge variant="outline" className="px-2 py-1">
        {row.original.currency}
      </Badge>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "isActive",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const account = row.original;
      return (
        <Badge
          className={`${
            account.isActive
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
          } px-2 py-1`}
        >
          {account.isActive ? (
            <CircleCheck className="h-3 w-3 mr-1" />
          ) : (
            <Loader className="h-3 w-3 mr-1" />
          )}
          {account.isActive ? "Active" : "Inactive"}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.isActive === value;
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const account = row.original;
      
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
            <EditPaymentAccountDialog account={account}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
            </EditPaymentAccountDialog>
            <DropdownMenuSeparator />
            <ToggleStatusDialog account={account}>
              <DropdownMenuItem
                onSelect={(e) => e.preventDefault()}
                className={account.isActive ? "text-orange-600 focus:text-orange-600" : "text-green-600 focus:text-green-600"}
              >
                <Power className="mr-2 h-4 w-4" />
                {account.isActive ? "Deactivate" : "Activate"}
              </DropdownMenuItem>
            </ToggleStatusDialog>
            <DropdownMenuSeparator />
            <DeletePaymentAccountDialog account={account}>
              <DropdownMenuItem
                onSelect={(e) => e.preventDefault()}
                className="text-red-600 focus:text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DeletePaymentAccountDialog>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
  },
];
