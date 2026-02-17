import { ColumnDef } from "@tanstack/react-table";
import {
  Shield,
  Users,
  Key,
  CheckCircle,
  XCircle,
  MoreVertical,
  Edit,
  Trash2,
  Copy,
  Eye,
} from "lucide-react";
import { toast } from "sonner";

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
import { AccessControlItem } from "@/types/access-control";

import { DataTableColumnHeader } from "../../../../../../components/data-table/data-table-column-header";

import { AccessControlViewer } from "./access-control-viewer";

const getStatusIcon = (status: string) => {
  switch (status) {
    case "Active":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "Inactive":
      return <XCircle className="h-4 w-4 text-gray-500" />;
    default:
      return <XCircle className="h-4 w-4 text-gray-500" />;
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case "Role":
      return <Shield className="h-4 w-4 text-blue-500" />;
    case "Permission":
      return <Key className="h-4 w-4 text-purple-500" />;
    case "User Assignment":
      return <Users className="h-4 w-4 text-green-500" />;
    default:
      return <Shield className="h-4 w-4 text-gray-500" />;
  }
};

const getStatusVariant = (
  status: string
): "default" | "secondary" | "outline" | "destructive" => {
  switch (status) {
    case "Active":
      return "default";
    case "Inactive":
      return "secondary";
    default:
      return "secondary";
  }
};

export const accessControlColumns: ColumnDef<AccessControlItem>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ??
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
      <DataTableColumnHeader column={column} title="Name" />
    ),
    cell: ({ row }) => {
      return <AccessControlViewer item={row.original} />;
    },
    enableSorting: true,
  },
  {
    accessorKey: "type",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Type" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        {getTypeIcon(row.original.type)}
        <Badge variant="outline" className="capitalize">
          {row.original.type}
        </Badge>
      </div>
    ),
    enableSorting: true,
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
    accessorKey: "resource",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Resource" />
    ),
    cell: ({ row }) => (
      <div className="max-w-[200px] truncate text-sm">
        {row.original.resource ?? "-"}
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "actions",
    id: "actionsList",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Actions" />
    ),
    cell: ({ row }) => (
      <div className="max-w-[150px] truncate text-sm">
        {row.original.actions ?? "-"}
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "assignedTo",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Assigned To" />
    ),
    cell: ({ row }) => (
      <div className="max-w-[150px] truncate text-sm">
        {row.original.assignedTo ?? "-"}
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "permissionCount",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Permissions" />
    ),
    cell: ({ row }) => {
      // Only show for roles
      if (row.original.type !== "Role") return null;

      return (
        <div className="flex items-center justify-center">
          <Badge variant="secondary" className="font-mono">
            {row.original.permissionCount ?? 0}
          </Badge>
        </div>
      );
    },
    enableSorting: true,
  },
  // {
  //   id: "rowActions",
  //   cell: ({ row }) => (
  //     <DropdownMenu>
  //       <DropdownMenuTrigger asChild>
  //         <Button
  //           variant="ghost"
  //           className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
  //           size="icon"
  //         >
  //           <MoreVertical />
  //           <span className="sr-only">Open menu</span>
  //         </Button>
  //       </DropdownMenuTrigger>
  //       {/* <DropdownMenuContent align="end" className="w-40">
  //         <DropdownMenuItem>
  //           <Eye className="mr-2 h-4 w-4" />
  //           View Details
  //         </DropdownMenuItem>
  //         <DropdownMenuItem>
  //           <Edit className="mr-2 h-4 w-4" />
  //           Edit
  //         </DropdownMenuItem>
  //         <DropdownMenuItem>
  //           <Copy className="mr-2 h-4 w-4" />
  //           Duplicate
  //         </DropdownMenuItem>
  //         <DropdownMenuSeparator />
  //         <DropdownMenuItem
  //           className="text-destructive focus:text-destructive"
  //           onClick={() => {
  //             toast.promise(
  //               new Promise((resolve) => setTimeout(resolve, 1000)),
  //               {
  //                 loading: `Deleting ${row.original.name}...`,
  //                 success: "Deleted successfully",
  //                 error: "Failed to delete",
  //               }
  //             );
  //           }}
  //         >
  //           <Trash2 className="mr-2 h-4 w-4" />
  //           Delete
  //         </DropdownMenuItem>
  //       </DropdownMenuContent> */}
  //     </DropdownMenu>
  //   ),
  //   enableSorting: false,
  // },
];