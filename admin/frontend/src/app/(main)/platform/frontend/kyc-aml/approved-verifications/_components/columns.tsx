import Link from "next/link";

import { ColumnDef } from "@tanstack/react-table";
import {
  User,
  Building2,
  Mail,
  Phone,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  EllipsisVertical,
  TrendingUp,
} from "lucide-react";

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
import { Progress } from "@/components/ui/progress";
import { ApprovedVerification } from "./schema";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";

export const approvedVerificationColumns: ColumnDef<ApprovedVerification>[] = [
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
      <DataTableColumnHeader column={column} title="Name" />
    ),
    cell: ({ row }) => {
      const verification = row.original;
      return (
        <div className="flex items-center gap-2">
          {verification.type === "INDIVIDUAL" ? (
            <User className="h-4 w-4 text-muted-foreground" />
          ) : (
            <Building2 className="h-4 w-4 text-muted-foreground" />
          )}
          <div className="flex flex-col">
            <span className="font-medium">{verification.name}</span>
            <span className="text-xs text-muted-foreground">
              {verification.type === "INDIVIDUAL" ? "Standard" : "Business"}
            </span>
          </div>
        </div>
      );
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
    accessorKey: "phone",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Phone" />
    ),
    cell: ({ row }) => {
      const phone = row.original.phone;
      return phone ? (
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{phone}</span>
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">N/A</span>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.original.status;
      const statusConfig: Record<
        ApprovedVerification["status"],
        { label: string; icon: typeof CheckCircle2; className: string }
      > = {
        PENDING: {
          label: "Pending",
          icon: Clock,
          className:
            "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
        },
        IN_PROGRESS: {
          label: "In Progress",
          icon: TrendingUp,
          className:
            "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
        },
        VERIFIED: {
          label: "Verified",
          icon: CheckCircle2,
          className:
            "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
        },
        REJECTED: {
          label: "Rejected",
          icon: XCircle,
          className:
            "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
        },
      };

      const config = statusConfig[status];
      const Icon = config.icon;

      return (
        <Badge className={`${config.className} px-2 py-1`}>
          <Icon className="h-3 w-3 mr-1" />
          {config.label}
        </Badge>
      );
    },
    enableSorting: true,
    filterFn: (row, id, value) => {
      return row.original.status === value;
    },
  },
  {
    accessorKey: "progress",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Progress" />
    ),
    cell: ({ row }) => {
      const progress = row.original.progress;
      return (
        <div className="flex items-center gap-2 w-32">
          <Progress value={progress} className="flex-1 h-2" />
          <span className="text-xs text-muted-foreground w-10 text-right">
            {progress}%
          </span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "riskRating",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Risk Rating" />
    ),
    cell: ({ row }) => {
      const riskRating = row.original.riskRating;
      if (!riskRating) {
        return <span className="text-sm text-muted-foreground">N/A</span>;
      }

      const riskConfig: Record<
        NonNullable<ApprovedVerification["riskRating"]>,
        { label: string; className: string }
      > = {
        LOW: {
          label: "Low",
          className:
            "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
        },
        MEDIUM: {
          label: "Medium",
          className:
            "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
        },
        HIGH: {
          label: "High",
          className:
            "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
        },
        VERY_HIGH: {
          label: "Very High",
          className:
            "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
        },
      };

      const config = riskConfig[riskRating];

      return (
        <Badge className={`${config.className} px-2 py-1`}>
          {config.label}
        </Badge>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "submittedAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Submitted" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Calendar className="h-4 w-4" />
        {new Date(row.original.submittedAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </div>
    ),
    enableSorting: true,
  },
  {
    id: "actions",
    cell: ({ row }) => (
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
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem asChild>
            <Link
              href={`/platform/frontend/kyc-aml/approved-verifications/${row.original.id}`}
            >
              View Details
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    enableSorting: false,
  },
];

