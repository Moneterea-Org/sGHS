"use client";

import { Users, Shield, Calendar, Activity, Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRoleById } from "@/hooks/access-control/use-roles";
import { RoleResponseDto } from "@/types/access-control";

import { AssignedUsers } from "./assigned-users";
import { PermissionsList } from "./permissions-list";
import { RoleOverview } from "./role-overview";

interface RoleDetailsProps {
  roleId: string;
  initialRole?: RoleResponseDto | null;
}

export function RoleDetails({ roleId, initialRole }: RoleDetailsProps) {
  const { data, isLoading, isError, error } = useRoleById(
    roleId,
    initialRole ?? undefined
  );

  // Use data from query or fallback to initialRole - ensures data is always available
  const role = data ?? initialRole;

  // Show loading state only if we don't have initialRole
  if (isLoading && !initialRole) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Loading role details...
          </p>
        </div>
      </div>
    );
  }

  if (isError && !role) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error?.message || "Failed to load role details. Please try again."}
        </AlertDescription>
      </Alert>
    );
  }

  if (!role) {
    return (
      <div className="flex items-center justify-center min-h-[400px] border rounded-lg border-dashed">
        <div className="text-center">
          <p className="text-muted-foreground">Role not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{role.name}</h1>
            <p className="text-muted-foreground">
              {role.description ?? "No description"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={role.status === "Active" ? "default" : "secondary"}
              className="capitalize"
            >
              {role.status}
            </Badge>
            <Badge variant="outline">
              {role.type === "System" ? "System Role" : "Custom Role"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Assigned Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{role.count?.staff ?? 0}</div>
            <p className="text-xs text-muted-foreground">
              Total users with this role
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Permissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {role.count?.permissions ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Total permissions assigned
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Created
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">
              {role.createdAt ? new Date(role.createdAt).toLocaleDateString("en-GB") : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">Creation date</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Last Modified
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">
              {role.updatedAt
                ? new Date(role.updatedAt).toLocaleDateString("en-GB")
                : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">Last update</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">
            Assigned Users ({role.count?.staff ?? 0})
          </TabsTrigger>
          <TabsTrigger value="permissions">
            Permissions ({role.count?.permissions ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <RoleOverview role={role} />
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <AssignedUsers users={role.staff ?? []} />
        </TabsContent>

        <TabsContent value="permissions" className="space-y-4">
          <PermissionsList permissions={role.permissions ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
