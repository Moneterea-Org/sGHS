"use client";

import Link from "next/link";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Building2, Mail, Phone, User } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Progress } from "@/components/ui/progress";
import type { PendingKycRecord } from "@/lib/api/kyc";

const statusStyles: Record<string, string> = {
  pending: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  in_progress: "border-sky-500/40 text-sky-600 bg-sky-500/10",
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

const getProgressPercent = (record: PendingKycRecord) => {
  const rawProgress = record.progress ?? 0;
  const maxSteps = record.type === "BUSINESS" ? 8 : 6;
  return rawProgress > maxSteps ? rawProgress : Math.round((rawProgress / maxSteps) * 100);
};

export const pendingKycColumns: ColumnDef<PendingKycRecord>[] = [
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
    accessorKey: "phone",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Phone" />,
    cell: ({ row }) => {
      const phone = row.original.phone;
      return phone ? (
        <div className="flex items-center gap-2 text-sm">
          <Phone className="size-4 text-muted-foreground" />
          <span>{phone}</span>
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">-</span>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={`px-2 text-xs font-medium capitalize ${statusStyles[row.original.status?.toLowerCase()] ?? "border-muted-foreground/30 text-muted-foreground"}`}
      >
        {row.original.status?.replace(/_/g, " ").toLowerCase() ?? "pending"}
      </Badge>
    ),
  },
  {
    accessorKey: "progress",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Progress" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-2 w-32">
        <Progress value={getProgressPercent(row.original)} className="flex-1 h-2" />
        <span className="text-xs text-muted-foreground w-10 text-right">
          {getProgressPercent(row.original)}%
        </span>
      </div>
    ),
  },
  {
    accessorKey: "submittedAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Submitted" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {formatDate(row.original.submittedAt)}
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
