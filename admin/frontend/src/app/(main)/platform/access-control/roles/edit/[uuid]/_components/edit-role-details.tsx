"use client";

import Link from "next/link";

import { ArrowLeft, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRoleById, useStaffByRole } from "@/hooks/access-control/use-roles";
import { RoleResponseDto } from "@/types/access-control";

import { EditRoleForm } from "./edit-role-form";

interface EditRoleDetailsProps {
  uuid: string;
}

export function EditRoleDetails({ uuid: roleId }: EditRoleDetailsProps) {
  const { data: roleData, isLoading: roleLoading } = useRoleById(roleId);
  const {
    data: staffData,
    isLoading: staffLoading,
    refetch,
  } = useStaffByRole(roleId);

  const isLoading = roleLoading || staffLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!roleData || !staffData) {
    return <div>Role not found</div>;
  }

  const role: RoleResponseDto = roleData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/platform/access-control/roles">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Roles
            </Link>
          </Button>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Edit Role</h1>
            <p className="text-muted-foreground">
              Modify role details, permissions, and user assignments for the
              sGHS platform.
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

        <div className="bg-muted/50 rounded-lg p-4">
          <h2 className="text-lg font-semibold">{role.name}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {role.description}
          </p>
        </div>
      </div>

      {/* Multisig Warning */}
      <Card className="border-primary/20 bg-primary/10 dark:bg-primary/950/20 dark:border-primary/80">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div>
              <h3 className="font-medium">Multisig Confirmation Required</h3>
              <p className="text-sm text-muted-foreground mt-1">
                All role modifications require approval from at least 2
                additional administrators due to sGHS security protocols.
                Changes will be submitted to the governance committee for
                review.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Role Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Assigned Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{staffData.staffCount}</div>
            <p className="text-xs text-muted-foreground">
              Users currently assigned to this role
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Permissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{role.permissions.length}</div>
            <p className="text-xs text-muted-foreground">
              Total permissions assigned
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Last Modified
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">
              {new Date(role.updatedAt).toLocaleDateString("en-GB")}
            </div>
            <p className="text-xs text-muted-foreground">
              by {role.updater?.firstName ?? "Unknown"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Edit Form */}
      <EditRoleForm
        role={role}
        staffData={staffData}
        onStaffRefresh={refetch}
      />
    </div>
  );
}
