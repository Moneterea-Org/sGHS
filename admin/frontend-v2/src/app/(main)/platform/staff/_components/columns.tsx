import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { cn, getInitials } from "@/lib/utils";
import type { StaffListItem, StaffStatus } from "@/lib/api/staff";
import { StaffActionsCell } from "./staff-actions-cell";

const statusStyles: Record<StaffStatus, string> = {
  active: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  inactive: "border-muted-foreground/30 text-muted-foreground",
  suspended: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  pending_approval: "border-sky-500/40 text-sky-600 bg-sky-500/10",
};

const formatStatus = (status: StaffStatus) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const formatDate = (value?: string) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return "-";
  }
};

export const staffColumns: ColumnDef<StaffListItem>[] = [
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
      `${row.firstName} ${row.lastName} ${row.email}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="Staff" />,
    cell: ({ row }) => {
      const name = `${row.original.firstName} ${row.original.lastName}`.trim();
      return (
        <div className="flex items-center gap-3">
          <Avatar className="size-9">
            <AvatarImage src={row.original.profileImage} alt={name} />
            <AvatarFallback>{getInitials(name)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{name}</span>
            <span className="text-muted-foreground text-xs">{row.original.email}</span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "role",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Role" />,
    cell: ({ row }) => {
      const roleName = row.original.role?.name;
      return roleName ? (
        <Badge variant="outline" className="px-2">
          {roleName}
        </Badge>
      ) : (
        <span className="text-muted-foreground text-sm">Unassigned</span>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={cn("px-2 text-xs font-medium capitalize", statusStyles[row.original.status])}
      >
        {formatStatus(row.original.status)}
      </Badge>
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
    cell: ({ row }) => <StaffActionsCell staff={row.original} />,
    enableSorting: false,
    enableHiding: false,
  },
];
