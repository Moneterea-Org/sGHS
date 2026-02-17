"use client";

import { Shield, CheckCircle, Users, Plus } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAllPermissions } from "@/hooks/access-control/use-permissions";

import { DataTable } from "./_components/data-table";

export default function Page() {
  // Fetch permissions data from backend API
  const { data } = useAllPermissions();

  if (!data) {
    return <div>Loading...</div>;
  }

  const totalPermissions = data.length;
  const activePermissions = data.filter((p) => p.status === "Active").length;
  const inactivePermissions = data.filter(
    (p) => p.status === "Inactive"
  ).length;

  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const newPermissions = data.filter(
    (p) => new Date(p.createdAt).getTime() >= cutoff
  ).length;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            sGHS Platform Permissions
          </h1>
          <p className="text-muted-foreground">
            Manage and monitor permissions for the sGHS platform access control
            system.
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total - Neutral */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Total Permissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPermissions}</div>
            <p className="text-xs text-muted-foreground">
              Across all categories
            </p>
          </CardContent>
        </Card>

        {/* Active - Green (Positive) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Active
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {activePermissions}
            </div>
            <p className="text-xs text-muted-foreground">Currently in use</p>
          </CardContent>
        </Card>

        {/* Inactive - Orange/Yellow (Warning) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Inactive
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                inactivePermissions > 0
                  ? "text-amber-600"
                  : "text-muted-foreground"
              }`}
            >
              {inactivePermissions}
            </div>
            <p className="text-xs text-muted-foreground">
              Scheduled for removal
            </p>
          </CardContent>
        </Card>

        {/* New Permissions - Blue (Informational) */}
        <Card
          className={
            newPermissions > 0
              ? "border-blue-200 bg-blue-50 dark:bg-blue-950/20"
              : ""
          }
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Permissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                newPermissions > 0 ? "text-blue-600" : "text-muted-foreground"
              }`}
            >
              {newPermissions}
            </div>
            <p className="text-xs text-muted-foreground">
              Permissions added in last 30 days
            </p>
          </CardContent>
        </Card>
      </div>

      <DataTable />
    </div>
  );
}
