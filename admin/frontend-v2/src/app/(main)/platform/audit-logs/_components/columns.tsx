import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { cn } from "@/lib/utils";
import type { AuditLogEntry } from "@/lib/api/audit-logs";

const statusStyles: Record<string, string> = {
  success: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  failed: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const severityStyles: Record<string, string> = {
  low: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  medium: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  high: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

export const auditLogColumns: ColumnDef<AuditLogEntry>[] = [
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
    id: "user",
    accessorFn: (row) =>
      `${row.userName} ${row.userEmail} ${row.action} ${row.resource ?? ""} ${row.description ?? ""}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="User" />,
    cell: ({ row }) => {
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.original.userName}</span>
          <span className="text-xs text-muted-foreground">{row.original.userEmail}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "action",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Action" />,
    cell: ({ row }) => {
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.original.action}</span>
          <span className="text-xs text-muted-foreground line-clamp-1">{row.original.description}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "resource",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Resource" />,
    cell: ({ row }) => {
      if (!row.original.resource) {
        return <span className="text-muted-foreground text-sm">-</span>;
      }
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium capitalize">{row.original.resource}</span>
          <span className="text-xs text-muted-foreground">{row.original.resourceId ?? "-"}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={cn(
          "px-2 text-xs font-medium capitalize",
          statusStyles[row.original.status] ?? "border-muted-foreground/30 text-muted-foreground",
        )}
      >
        {row.original.status}
      </Badge>
    ),
  },
  {
    accessorKey: "severity",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Severity" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={cn(
          "px-2 text-xs font-medium capitalize",
          severityStyles[row.original.severity] ?? "border-muted-foreground/30 text-muted-foreground",
        )}
      >
        {row.original.severity}
      </Badge>
    ),
  },
  {
    accessorKey: "timestamp",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Time" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">{formatDate(row.original.timestamp)}</span>
    ),
  },
];
