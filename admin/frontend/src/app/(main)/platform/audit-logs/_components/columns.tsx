"use client";

import Link from "next/link";

import { ColumnDef } from "@tanstack/react-table";
import {
  EllipsisVertical,
  Eye,
  Download,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Shield,
  User,
  Activity,
  Database,
  Settings,
  Lock,
  Unlock,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AuditLogPayload } from "@/types/auditlogs";

const getActionIcon = (action: string) => {
  const userActions = [
    "login",
    "logout",
    "user_created",
    "user_updated",
    "user_deleted",
    "profile_updated",
  ];
  const shieldActions = [
    "permission_granted",
    "permission_revoked",
    "compliance_check",
  ];

  if (userActions.includes(action)) return User;
  if (shieldActions.includes(action)) return Shield;
  if (action === "transaction_approved") return CheckCircle;
  if (action === "transaction_rejected" || action === "failed_login")
    return XCircle;
  if (action === "transaction_reviewed") return Eye;
  if (action === "system_configuration") return Settings;
  if (action === "data_export") return Download;
  if (action === "data_import") return Database;
  if (action === "password_changed" || action === "account_locked") return Lock;
  if (action === "account_unlocked") return Unlock;
  if (action === "audit_log_accessed") return Activity;

  return Activity;
};

const getDepartmentColor = (department: string) => {
  switch (department) {
    case "operations":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "compliance":
      return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
    case "finance":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "technology":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    case "customer_support":
      return "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  }
};

const statusColors = {
  success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  warning:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

const severityColors = {
  low: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  medium: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  critical: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export const auditLogColumns: ColumnDef<AuditLogPayload, unknown>[] = [
  {
    accessorKey: "timestamp",
    header: "Timestamp",
    cell: ({ row }) => {
      const timestamp = new Date(row.getValue("timestamp"));
      return (
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <div>
            <div className="font-medium">
              {timestamp.toLocaleDateString("en-US")}
            </div>
            <div className="text-sm text-muted-foreground">
              {timestamp.toLocaleTimeString("en-US")}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "userName",
    header: "User",
    cell: ({ row }) => {
      const userName = String(row.getValue("userName"));
      const userEmail = row.original.userEmail;

      return (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <div className="font-medium">{userName}</div>
            <div className="text-sm text-muted-foreground">{userEmail}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "action",
    header: "Action",
    cell: ({ row }) => {
      const action = String(row.getValue("action"));
      const ActionIcon = getActionIcon(action);

      return (
        <div className="flex items-center gap-2">
          <ActionIcon className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium capitalize">
            {action.replace("_", " ")}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => {
      const description = String(row.getValue("description"));
      return (
        <div className="max-w-[300px]">
          <p className="text-sm">{description}</p>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = String(row.getValue("status"));
      return (
        <Badge
          className={`${statusColors[status as keyof typeof statusColors]} px-2 py-1`}
        >
          {status === "success" ? (
            <CheckCircle className="h-3 w-3 mr-1" />
          ) : status === "failed" ? (
            <XCircle className="h-3 w-3 mr-1" />
          ) : (
            <AlertTriangle className="h-3 w-3 mr-1" />
          )}
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Badge>
      );
    },
  },
  {
    accessorKey: "severity",
    header: "Severity",
    cell: ({ row }) => {
      const severity = String(row.getValue("severity"));
      return (
        <Badge
          className={`${severityColors[severity as keyof typeof severityColors]} px-2 py-1`}
        >
          {severity.charAt(0).toUpperCase() + severity.slice(1)}
        </Badge>
      );
    },
  },
  {
    accessorKey: "ipAddress",
    header: "IP Address",
    cell: ({ row }) => {
      const ipAddress = String(row.getValue("ipAddress"));
      const location = row.original.location;

      return (
        <div>
          <div className="font-mono text-sm">{ipAddress}</div>
          <div className="text-xs text-muted-foreground">{location}</div>
        </div>
      );
    },
  },
  {
    accessorKey: "resource",
    header: "Resource",
    cell: ({ row }) => {
      const resource = row.original.resource;
      const resourceId = row.original.resourceId;

      return (
        <div>
          <div className="font-medium capitalize">
            {resource ? resource.replace("_", " ") : "N/A"}
          </div>
          {resourceId && (
            <div className="text-xs text-muted-foreground font-mono">
              {resourceId}
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/platform/audit-logs/details/${row.original.id}`}>
              <Eye className="h-4 w-4 mr-2" />
              View Details
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Download className="h-4 w-4 mr-2" />
                Export Log
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href={`/platform/audit-logs/user-activity/${row.original.id}`}
                >
                  <Activity className="h-4 w-4 mr-2" />
                  View User Activity
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];
