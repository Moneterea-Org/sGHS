"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { ClientListItem } from "@/lib/api/clients";

import { ClientActionsCell } from "./client-actions-cell";

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

const statusStyles: Record<string, string> = {
  active: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  inactive: "border-muted-foreground/30 text-muted-foreground bg-muted/20",
  suspended: "border-rose-500/40 text-rose-600 bg-rose-500/10",
  pending: "border-amber-500/40 text-amber-600 bg-amber-500/10",
};

export const clientColumns: ColumnDef<ClientListItem>[] = [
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
    id: "client",
    accessorFn: (row) => `${row.firstName ?? ""} ${row.lastName ?? ""} ${row.email ?? ""}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="Client" />,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          {row.original.firstName} {row.original.lastName}
        </span>
        <span className="text-xs text-muted-foreground">{row.original.email}</span>
      </div>
    ),
  },
  {
    accessorKey: "phone",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Phone" />,
    cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.phone ?? "-"}</span>,
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => {
      const status = (row.original.accountStatus ?? row.original.status)?.toLowerCase() ?? "inactive";
      return (
        <Badge
          variant="outline"
          className={`px-2 text-xs font-medium capitalize ${statusStyles[status] ?? "border-muted-foreground/30 text-muted-foreground"}`}
        >
          {status}
        </Badge>
      );
    },
  },
  {
    id: "verification",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Verification" />,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium capitalize">
          {row.original.verificationStatus?.replace(/_/g, " ") ?? "unverified"}
        </span>
        <span className="text-xs text-muted-foreground">{row.original.kycLevel ?? "-"}</span>
      </div>
    ),
  },
  {
    id: "sghsBalance",
    header: ({ column }) => <DataTableColumnHeader column={column} title="sGHS Balance" />,
    cell: ({ row }) => (
      <span className="text-sm font-medium">
        {row.original.tokenDetails?.balance ? `${row.original.tokenDetails.balance} sGHS` : "-"}
      </span>
    ),
  },
  {
    accessorKey: "lastLogin",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Last Login" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">{formatDate(row.original.lastLogin)}</span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">{formatDate(row.original.createdAt)}</span>
    ),
  },
  {
    id: "actions",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Actions" />,
    cell: ({ row }) => <ClientActionsCell client={row.original} />,
    enableSorting: false,
  },
];
