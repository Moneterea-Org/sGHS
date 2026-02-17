import { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle } from "lucide-react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { PermissionResponseDto } from "@/types/access-control";

import { getActionColor, getRiskColor, StatusBadge } from "./columns-helpers";
import { ActionsCell } from "./permission-actions-cell";
import { PermissionViewer } from "./permission-viewer";

export const permissionColumns: ColumnDef<PermissionResponseDto>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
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
    accessorKey: "name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Permission" />
    ),
    cell: ({ row }) => <PermissionViewer permission={row.original} />,
    enableSorting: false,
  },
  {
    accessorKey: "resource",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Resource" />
    ),
    cell: ({ row }) => (
      <div className="w-24">
        <Badge
          variant="outline"
          className="text-muted-foreground px-1.5 capitalize"
        >
          {row.original.resource?.replace("_", " ") || "N/A"}
        </Badge>
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "action",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Action" />
    ),
    cell: ({ row }) => (
      <Badge className={getActionColor(row.original.action)}>
        {row.original.action}
      </Badge>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "category",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Category" />
    ),
    cell: ({ row }) => (
      <div className="w-32">
        {row.original.category ? (
          <Badge variant="secondary" className="px-1.5">
            {row.original.category}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
    enableSorting: false,
  },
  {
    accessorKey: "riskLevel",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Risk Level" />
    ),
    cell: ({ row }) => (
      <Badge className={getRiskColor(row.original.riskLevel)}>
        {row.original.riskLevel === "High" && (
          <AlertTriangle className="h-3 w-3 mr-1" />
        )}
        <span>{row.original.riskLevel}</span>
      </Badge>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "assignedRoleCount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Assigned Roles" />
    ),
    cell: ({ row }) => (
      <div className="text-sm text-muted-foreground">
        {row.original.assignedRoleCount ?? 0} roles
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "usageCount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Usage" />
    ),
    cell: ({ row }) => (
      <div className="text-sm font-medium">
        {row.original.usageCount?.toLocaleString() ?? 0}
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "lastUsed",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Last Used" />
    ),
    cell: ({ row }) => (
      <div className="text-sm text-muted-foreground">
        {row.original.lastUsed
          ? new Date(row.original.lastUsed).toLocaleDateString("en-GB")
          : "Never"}
      </div>
    ),
    enableSorting: false,
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => <ActionsCell permission={row.original} />,
    enableSorting: false,
  },
];