import Link from "next/link";

import { useSortable } from "@dnd-kit/sortable";
import { ColumnDef } from "@tanstack/react-table";
import {
  CircleCheck,
  Loader,
  Eye,
  Mail,
  Shield,
  Calendar,
  GripVertical,
  FileText,
  EllipsisVertical,
  CheckCircle2,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActivateStaffMember } from "@/hooks/use-staff";
import { StaffListItem } from "@/types/staff";

import { DataTableColumnHeader } from "../../../../../components/data-table/data-table-column-header";

import { TableCellViewer } from "./table-cell-viewer";

function DragHandle({ id }: { id: string }) {
  const { attributes, listeners } = useSortable({
    id,
  });

  return (
    <Button
      {...attributes}
      {...listeners}
      variant="ghost"
      size="icon"
      className="text-muted-foreground size-7 hover:bg-transparent"
    >
      <GripVertical className="text-muted-foreground size-3" />
      <span className="sr-only">Drag to reorder</span>
    </Button>
  );
}

function StaffActionsCell({ staff }: { staff: StaffListItem }) {
  const isPendingApproval = staff.status === "pending_approval";
  const activateMutation = useActivateStaffMember(staff.id);

  return (
    <div className="flex items-center gap-2">
      {/* Core action button - visible */}
      <Button variant="outline" size="sm" className="h-8" asChild>
        <Link href={`/platform/staff/details/${staff.id}`}>
          <Eye className="mr-1.5 h-3.5 w-3.5" />
          View
        </Link>
      </Button>

      {/* Approve button - only show for pending approval */}
      {isPendingApproval && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="default"
              size="sm"
              className="h-8 bg-green-600 hover:bg-green-700"
              disabled={activateMutation.isPending}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Approve
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Approve Staff Member</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to approve {staff.firstName}{" "}
                {staff.lastName}? This will activate their account and allow
                them to access the system.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={activateMutation.isPending}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => activateMutation.mutate()}
                disabled={activateMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {activateMutation.isPending ? "Approving..." : "Approve"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Additional actions - in dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
            size="icon"
          >
            <EllipsisVertical className="h-4 w-4" />
            <span className="sr-only">More actions</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={`/platform/audit-logs/details/${staff.id}`}>
              <FileText className="h-4 w-4 mr-2" />
              Audit Logs
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export const staffColumns: ColumnDef<StaffListItem>[] = [
  {
    id: "drag",
    header: () => null,
    cell: ({ row }) => <DragHandle id={row.original.id} />,
    enableSorting: false,
    enableHiding: false,
  },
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
    accessorKey: "firstName",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />;
    },
    enableSorting: true,
  },
  {
    accessorKey: "email",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Email" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Mail className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm">{row.original.email}</span>
      </div>
    ),
    enableSorting: true,
  },
  {
    accessorKey: "role",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Role" />
    ),
    cell: ({ row }) => {
      const roleColors: Record<string, string> = {
        "Super Administrator": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
        "Administrator": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
        "Manager": "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
        "Operator": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
        "Analyst": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      };

      const roleName = row.original.role?.name ?? "Operator";
      return (
        <Badge className={`${roleColors[roleName] ?? "bg-gray-100 text-gray-800"} px-2 py-1`}>
          <Shield className="h-3 w-3 mr-1" />
          {roleName}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.role?.name === value;
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const statusColors: Record<StaffListItem["status"], string> = {
        active:
          "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
        inactive:
          "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
        suspended: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
        pending_approval:
          "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      };

      return (
        <Badge className={`${statusColors[row.original.status]} px-2 py-1`}>
          {row.original.status === "active" ? (
            <CircleCheck className="h-3 w-3 mr-1" />
          ) : (
            <Loader className="h-3 w-3 mr-1" />
          )}
          {row.original.status
            .replace("_", " ")
            .replace(/\b\w/g, (l) => l.toUpperCase())}
        </Badge>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "permissions",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Permissions" />
    ),
    cell: ({ row }) => {
      const permissions = row.original.role?.permissions ?? [];
      return (
        <div className="flex flex-wrap gap-1">
          {permissions.slice(0, 2).map((permission) => (
            <Badge key={permission.id} variant="secondary" className="text-xs">
              {permission.name}
            </Badge>
          ))}
          {permissions.length > 2 && (
            <Badge variant="secondary" className="text-xs">
              +{permissions.length - 2} more
            </Badge>
          )}
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "lastLogin",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Last Login" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Calendar className="h-4 w-4" />
        {row.original.lastLogin
          ? new Date(row.original.lastLogin).toLocaleDateString("en-US")
          : "Never"}
      </div>
    ),
    enableSorting: true,
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => <StaffActionsCell staff={row.original} />,
    enableSorting: false,
  },
];