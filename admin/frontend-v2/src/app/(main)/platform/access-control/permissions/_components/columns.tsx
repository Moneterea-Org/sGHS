import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { cn } from "@/lib/utils";
import type { PermissionSummary } from "@/lib/api/permissions";
import { PermissionActionsCell } from "./permission-actions-cell";

const statusStyles: Record<string, string> = {
  active: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  inactive: "border-muted-foreground/30 text-muted-foreground",
  deprecated: "border-amber-500/40 text-amber-600 bg-amber-500/10",
};

const riskStyles: Record<string, string> = {
  low: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  medium: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  high: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return "-";
  }
};

export const permissionColumns: ColumnDef<PermissionSummary>[] = [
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
    id: "name",
    accessorFn: (row) =>
      `${row.name} ${row.value ?? ""} ${row.category ?? ""} ${row.resource ?? ""} ${row.action ?? ""}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="Permission" />,
    cell: ({ row }) => {
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.original.name}</span>
          <span className="text-xs text-muted-foreground">{row.original.value}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "category",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Category" />,
    cell: ({ row }) => (
      <div className="w-32">
        <Badge variant="outline" className="px-1.5 text-muted-foreground capitalize">
          {row.original.category}
        </Badge>
      </div>
    ),
    enableSorting: false,
  },
  {
    id: "scope",
    accessorFn: (row) => `${row.resource}.${row.action}`,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Scope" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {row.original.resource}.{row.original.action}
      </span>
    ),
  },
  {
    accessorKey: "riskLevel",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Risk" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={cn(
          "px-2 text-xs font-medium capitalize",
          riskStyles[row.original.riskLevel?.toLowerCase()] ?? "border-muted-foreground/30 text-muted-foreground",
        )}
      >
        {row.original.riskLevel?.toLowerCase() ?? "unknown"}
      </Badge>
    ),
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={cn(
          "px-2 text-xs font-medium capitalize",
          statusStyles[row.original.status?.toLowerCase()] ?? "border-muted-foreground/30 text-muted-foreground",
        )}
      >
        {row.original.status?.toLowerCase() ?? "unknown"}
      </Badge>
    ),
  },
  {
    accessorKey: "assignedRoleCount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Roles" />,
    cell: ({ row }) => (
      <span className="text-sm font-medium">{row.original.assignedRoleCount}</span>
    ),
  },
  {
    accessorKey: "usageCount",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Usage" />,
    cell: ({ row }) => {
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">
            {row.original.usageCount?.toLocaleString() ?? "0"}
          </span>
          <span className="text-xs text-muted-foreground">{formatDate(row.original.lastUsed)}</span>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <PermissionActionsCell permission={row.original} />,
    enableSorting: false,
    enableHiding: false,
  },
];
