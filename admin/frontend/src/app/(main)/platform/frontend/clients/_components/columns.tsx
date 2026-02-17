"use client";

import Link from "next/link";

import { ColumnDef } from "@tanstack/react-table";
import {
  MoreHorizontal,
  Eye,
  Download,
  User,
  Building,
  Shield,
  Wallet,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  LucideIcon,
} from "lucide-react";
import { z } from "zod";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { clientSchema } from "./schema";

const getClientTypeIcon = (clientType: string): LucideIcon => {
  switch (clientType) {
    case "individual":
    case "standard":
      return User;
    case "business":
    case "financial_institution":
    case "merchant":
      return Building;
    case "government":
      return Shield;
    default:
      return User;
  }
};

const getVerificationStatusColor = (status: string): string => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    case "verified":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "rejected":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    case "suspended":
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  }
};

const getAccountStatusColor = (status: string): string => {
  switch (status) {
    case "active":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "inactive":
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    case "suspended":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    case "under_review":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  }
};

const getRiskLevelColor = (riskLevel: string): string => {
  switch (riskLevel) {
    case "low":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "medium":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    case "high":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    case "critical":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  }
};

export const clientColumns: ColumnDef<z.infer<typeof clientSchema>>[] = [
  {
    accessorKey: "firstName",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Client" />
    ),
    cell: ({ row }) => {
      const firstName = row.original.firstName;
      const lastName = row.original.lastName;
      const email = row.original.email;
      const clientType = row.original.clientType;
      const ClientTypeIcon = getClientTypeIcon(clientType);

      return (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
            <ClientTypeIcon className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <div className="font-medium">
              {firstName} {lastName}
            </div>
            <div className="text-sm text-muted-foreground">{email}</div>
            <Badge variant="outline" className="text-xs">
              {clientType === "standard" ? "Standard" : clientType.replace("_", " ")}
            </Badge>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "verificationStatus",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Verification" />
    ),
    cell: ({ row }) => {
      const status = row.original.verificationStatus;
      const kycLevel = row.original.kycLevel;

      return (
        <div className="space-y-1">
          <Badge className={`${getVerificationStatusColor(status)} px-2 py-1`}>
            {status === "verified" ? (
              <CheckCircle className="h-3 w-3 mr-1" />
            ) : status === "rejected" ? (
              <XCircle className="h-3 w-3 mr-1" />
            ) : status === "pending" ? (
              <Clock className="h-3 w-3 mr-1" />
            ) : status === "unverified" ? (
              <AlertTriangle className="h-3 w-3 mr-1" />
            ) : (
              <AlertTriangle className="h-3 w-3 mr-1" />
            )}
            {status === "unverified" ? "Unverified" : status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
          <div className="text-xs text-muted-foreground">
            KYC: {kycLevel.startsWith("TIER_") ? kycLevel.replace("_", " ") : kycLevel.charAt(0).toUpperCase() + kycLevel.slice(1)}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "tokenDetails.balance",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="sGHS Balance" />
    ),
    cell: ({ row }) => {
      const balance = row.original.tokenDetails.balance;
      const transactionCount = row.original.tokenDetails.transactionCount;

      return (
        <div className="text-right">
          <div className="font-medium">GH₵{balance}</div>
          <div className="text-sm text-muted-foreground">
            {transactionCount} transactions
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "complianceInfo.riskLevel",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Risk Level" />
    ),
    cell: ({ row }) => {
      const riskLevel = row.original.complianceInfo.riskLevel;
      const amlRiskScore = row.original.complianceInfo.amlRiskScore;
      const flaggedTransactions =
        row.original.complianceInfo.flaggedTransactions;

      return (
        <div className="space-y-1">
          <Badge className={`${getRiskLevelColor(riskLevel)} px-2 py-1`}>
            {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)}
          </Badge>
          <div className="text-xs text-muted-foreground">
            Score: {amlRiskScore} | Flagged: {flaggedTransactions}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "accountStatus",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.original.accountStatus;
      const lastLogin = row.original.lastLogin;

      return (
        <div className="space-y-1">
          <Badge className={`${getAccountStatusColor(status)} px-2 py-1`}>
            {status === "active" ? (
              <CheckCircle className="h-3 w-3 mr-1" />
            ) : status === "suspended" ? (
              <XCircle className="h-3 w-3 mr-1" />
            ) : status === "under_review" || status === "pending_activation" ? (
              <Clock className="h-3 w-3 mr-1" />
            ) : (
              <AlertTriangle className="h-3 w-3 mr-1" />
            )}
            {status.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
          </Badge>
          {lastLogin && (
            <div className="text-xs text-muted-foreground">
              Last login: {new Date(lastLogin).toLocaleDateString("en-US")}
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "city",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Location" />
    ),
    cell: ({ row }) => {
      const city = row.original.city || "N/A";
      const country = row.original.country;

      return (
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          <div>
            <div className="font-medium">{city}</div>
            <div className="text-sm text-muted-foreground">{country}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created" />
    ),
    cell: ({ row }) => {
      const createdAt = new Date(row.original.createdAt);
      const createdBy = row.original.createdBy;

      return (
        <div>
          <div className="font-medium">
            {createdAt.toLocaleDateString("en-US")}
          </div>
          <div className="text-sm text-muted-foreground">by {createdBy}</div>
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
          {/* Core action buttons - visible */}
          <Button
            variant="outline"
            size="sm"
            className="h-8"
            asChild
          >
            <Link
              href={`/platform/frontend/clients/details/${row.original.id}`}
            >
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              View
            </Link>
          </Button>
          {/* <Button
            variant="outline"
            size="sm"
            className="h-8"
            asChild
          >
            <Link href={`/platform/frontend/clients/edit/${row.original.id}`}>
              <User className="mr-1.5 h-3.5 w-3.5" />
              Edit
            </Link>
          </Button> */}
          
          {/* Additional actions - in dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
                size="icon"
              >
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">More actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem>
                <Wallet className="h-4 w-4 mr-2" />
                View Wallet
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];
