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
import { EllipsisVertical, Eye, Power, Copy, CheckCircle } from "lucide-react";
import { BurnAddress } from "@/types/burn-addresses";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ViewBalanceDialog } from "./view-balance-dialog";
import { ToggleBurnWalletDialog } from "./deactivate-burn-wallet-dialog";
import { toast } from "sonner";

export const burnAddressColumns: ColumnDef<BurnAddress>[] = [
  {
    accessorKey: "chainName",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Chain" />,
    cell: ({ row }) => {
      const chain = row.original;
      return (
        <div className="flex flex-col">
          <span className="font-medium">{chain.chainName}</span>
          <span className="text-xs text-muted-foreground">{chain.chainId}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "address",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Address" />,
    cell: ({ row }) => {
      const address = row.getValue("address") as string;
      const shortened = `${address.slice(0, 6)}...${address.slice(-4)}`;
      return (
        <div className="flex items-center gap-2">
          <code className="text-sm font-mono">{shortened}</code>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => {
              navigator.clipboard.writeText(address);
              toast.success("Address copied to clipboard");
            }}
          >
            <Copy className="h-3 w-3" />
          </Button>
        </div>
      );
    },
  },
  {
    accessorKey: "isActive",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => {
      const isActive = row.getValue("isActive") as boolean;
      return (
        <Badge variant={isActive ? "default" : "secondary"}>
          {isActive ? "Active" : "Inactive"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const address = row.original;
      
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
            <ViewBalanceDialog address={address}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Eye className="mr-2 h-4 w-4" />
                View Balance
              </DropdownMenuItem>
            </ViewBalanceDialog>
            <DropdownMenuSeparator />
            {address.isActive ? (
              <ToggleBurnWalletDialog address={address} action="deactivate">
                <DropdownMenuItem
                  onSelect={(e) => e.preventDefault()}
                  className="text-orange-600 focus:text-orange-600"
                >
                  <Power className="mr-2 h-4 w-4" />
                  Deactivate
                </DropdownMenuItem>
              </ToggleBurnWalletDialog>
            ) : (
              <ToggleBurnWalletDialog address={address} action="activate">
                <DropdownMenuItem
                  onSelect={(e) => e.preventDefault()}
                  className="text-green-600 focus:text-green-600"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Activate
                </DropdownMenuItem>
              </ToggleBurnWalletDialog>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
  },
];

