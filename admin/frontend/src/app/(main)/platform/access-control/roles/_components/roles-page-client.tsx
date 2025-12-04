"use client";

import { Shield, Users, Lock, AlertCircle } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAllRoles } from "@/hooks/access-control/use-roles";
import { RoleResponseDto } from "@/types/access-control";

import { DataTable } from "./data-table";

interface RolesPageClientProps {
  initialRoles?: RoleResponseDto[];
}

export function RolesPageClient({ initialRoles }: RolesPageClientProps) {
  // Use the query hook for real-time updates
  const { data } = useAllRoles(initialRoles);

  // Use data from query or fallback to initialData - ensures data is always available
  const currentData = data ?? initialRoles ?? [];

  const totalRoles = currentData.length;
  const activeRoles = currentData.filter((r) => r.status === "Active").length;
  const systemRoles = currentData.filter((r) => r.type === "System").length;
  const customRoles = currentData.filter((r) => r.type === "Custom").length;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            sGHS Platform Roles
          </h1>
          <p className="text-muted-foreground">
            Manage user roles and assign permissions for the sGHS platform.
            Create custom roles or modify system roles to control access to
            platform features.
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Total Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRoles}</div>
            <p className="text-xs text-muted-foreground">
              System and custom roles
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Active Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {activeRoles}
            </div>
            <p className="text-xs text-muted-foreground">Currently in use</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Lock className="h-4 w-4" />
              System Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {systemRoles}
            </div>
            <p className="text-xs text-muted-foreground">Protected roles</p>
          </CardContent>
        </Card>

        <Card
          className={customRoles > 0 ? "border-primary/20 bg-primary/5" : ""}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Custom Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                customRoles > 0 ? "text-primary" : ""
              }`}
            >
              {customRoles}
            </div>
            <p className="text-xs text-muted-foreground">
              Organization-specific
            </p>
          </CardContent>
        </Card>
      </div>

      <DataTable initialData={currentData} />
    </div>
  );
}

