"use client";

import Link from "next/link";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Building2, Mail, User, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import type { FailedKycRecord } from "@/lib/api/kyc";

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

export const failedKycColumns: ColumnDef<FailedKycRecord>[] = [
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
    id: "applicant",
    accessorFn: (row) => `${row.name ?? ""} ${row.email ?? ""}`.trim(),
    header: ({ column }) => <DataTableColumnHeader column={column} title="Applicant" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="text-muted-foreground">
          {row.original.type === "BUSINESS" ? <Building2 className="size-4" /> : <User className="size-4" />}
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.original.name || "Unknown"}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.type === "BUSINESS" ? "Business" : "Individual"}
          </span>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "email",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Email" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-sm">
        <Mail className="size-4 text-muted-foreground" />
        <span>{row.original.email || "-"}</span>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: () => (
      <Badge variant="outline" className="px-2 text-xs font-medium border-rose-500/40 text-rose-600 bg-rose-500/10">
        <XCircle className="mr-1 size-3" />
        Rejected
      </Badge>
    ),
  },
  {
    accessorKey: "rejectionReason",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Reason" />,
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground line-clamp-1">
        {row.original.rejectionReason || "-"}
      </span>
    ),
  },
  {
    accessorKey: "reviewedAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Reviewed" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">{formatDate(row.original.reviewedAt)}</span>
    ),
  },
  {
    accessorKey: "reviewedBy",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Reviewer" />,
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.reviewedBy || "-"}
      </span>
    ),
  },
  {
    id: "actions",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Actions" />,
    cell: ({ row }) => (
      <Button variant="outline" size="sm" className="h-8" asChild>
        <Link href={`/platform/kyc/pending/details/${row.original.id}?type=${row.original.type}`}>
          View
        </Link>
      </Button>
    ),
    enableSorting: false,
  },
];
