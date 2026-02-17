import Link from "next/link";

import { ColumnDef } from "@tanstack/react-table";
import {
  Shield,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Settings,
} from "lucide-react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
  Tooltip,
} from "@/components/ui/tooltip";
import { formatDateTime } from "@/lib/format-time";
import { RoleResponseDto } from "@/types/access-control";

import { DeleteRoleDialog } from "./delete-role-dialog";
import { RoleViewer } from "./role-viewer";

const getStatusIcon = (status: string) => {
  switch (status) {
    case "Active":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "Inactive":
      return <XCircle className="h-4 w-4 text-gray-500" />;
    case "Pending":
      return <Clock className="h-4 w-4 text-yellow-500" />;
    default:
      return <Clock className="h-4 w-4 text-gray-500" />;
  }
};

const getStatusVariant = (status: string) => {
  switch (status) {
    case "Active":
      return "default";
    case "Inactive":
      return "secondary";
    case "Pending":
      return "outline";
    default:
      return "secondary";
  }
};

export const roleColumns: ColumnDef<RoleResponseDto>[] = [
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
      <DataTableColumnHeader column={column} title="Role Name" />
    ),
    cell: ({ row }) => {
      return <RoleViewer role={row.original} />;
    },
    enableSorting: true,
  },
  {
    accessorKey: "description",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Description" />
    ),
    cell: ({ row }) => (
      <div className="max-w-[300px] truncate text-sm text-muted-foreground">
        {row.original.description ?? "No description"}
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        {getStatusIcon(row.original.status)}
        <Badge
          variant={getStatusVariant(row.original.status)}
          className="capitalize"
        >
          {row.original.status}
        </Badge>
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "type",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Type" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        {row.original.type === "System" ? (
          <Settings className="h-4 w-4 text-blue-500" />
        ) : (
          <Shield className="h-4 w-4 text-purple-500" />
        )}
        <Badge variant="outline" className="text-xs">
          {row.original.type}
        </Badge>
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "_count.staff",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Users" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">
          {row.original.count?.staff ?? 0}
        </span>
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "permissions",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Permissions" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Badge variant="secondary" className="font-mono text-xs">
          {row.original.permissions?.length ?? 0}
        </Badge>
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "updatedAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Last Modified" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.original.updatedAt);
      const now = new Date();
      const diffInHours = Math.floor(
        (now.getTime() - date.getTime()) / (1000 * 60 * 60)
      );

      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-2 group cursor-help">
                <div className="text-xs text-muted-foreground">
                  {new Date(row.original.updatedAt).toLocaleDateString("en-GB")}
                </div>
                {/* Recency indicator */}
                {diffInHours < 24 && (
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{formatDateTime(row.original.updatedAt)}</p>
              {diffInHours < 1 && (
                <p className="text-green-600">✓ Modified recently</p>
              )}
              {diffInHours >= 1 && diffInHours < 24 && (
                <p className="text-amber-600">↻ Modified today</p>
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    },
    enableSorting: true,
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        {/* Core action buttons - visible */}
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          asChild
        >
          <Link
            href={`/platform/access-control/roles/details/${row.original.id}`}
          >
            <Eye className="mr-1.5 h-3.5 w-3.5" />
            View
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          asChild
        >
          <Link
            href={`/platform/access-control/roles/edit/${row.original.id}`}
          >
            <Edit className="mr-1.5 h-3.5 w-3.5" />
            Edit
          </Link>
        </Button>
        
        {/* Additional actions - in dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
              size="icon"
            >
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">More actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DeleteRoleDialog role={row.original}>
              <DropdownMenuItem
                variant="destructive"
                onSelect={(e) => e.preventDefault()}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Role
              </DropdownMenuItem>
            </DeleteRoleDialog>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
    enableSorting: false,
  },
];
