"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

import { Shield, Users, Key, UserCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAccessControlOverview } from "@/hooks/access-control/access-control-overview";
import {
  RoleResponseDto,
  PermissionResponseDto,
} from "@/types/access-control";

// Lazy load DataTable component (includes React Table and DnD)
const DataTable = dynamic(
  () => import("./data-table").then((mod) => ({ default: mod.DataTable })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    ),
  }
);

interface UserAssignment {
  id: string;
  staffId: string;
  staffName: string;
  staffEmail: string;
  roleId: string;
  roleName: string;
  assignedAt: string;
  assignedBy: string;
  status: "Active" | "Inactive";
}

interface AccessControlPageClientProps {
  initialRoles?: RoleResponseDto[];
  initialPermissions?: PermissionResponseDto[];
  initialUserAssignments?: UserAssignment[];
}

export function AccessControlPageClient({
  initialRoles,
  initialPermissions,
  initialUserAssignments,
}: AccessControlPageClientProps) {
  const { data, stats, isLoading, isError, refetch } = useAccessControlOverview(
    initialRoles,
    initialPermissions,
    initialUserAssignments
  );

  // Show loading state only if we don't have initialData
  if (isLoading && !initialRoles && !initialPermissions && !initialUserAssignments) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">
              Loading access control data...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isError && data.length === 0) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-destructive">
              Error loading access control data
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            sGHS Platform Access Control
          </h1>
          <p className="text-muted-foreground">
            Manage roles, permissions, and user access control for the sGHS
            platform. Configure RBAC policies to ensure secure and compliant
            operations.
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Shield className="h-4 w-4" />
              All Access Control
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              Total items across all categories
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {stats.roles}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.systemRoles} system, {stats.customRoles} custom
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Key className="h-4 w-4" />
              Permissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.permissions}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.activePermissions} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              User Assignments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {stats.userAssignments}
            </div>
            <p className="text-xs text-muted-foreground">
              Staff with role assignments
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Data Table with built-in tabs */}
      <DataTable data={data} />
    </div>
  );
}

