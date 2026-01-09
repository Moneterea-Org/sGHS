"use client";

import { useState } from "react";

import { Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAllPermissions } from "@/hooks/access-control/use-permissions";
import {
  useUpdateRole,
  useUpdateRolePermissions,
} from "@/hooks/access-control/use-roles";
import { useAuth } from "@/hooks/use-auth"; // Assuming you have this
import {
  RoleResponseDto,
  StaffByRoleResponseDto,
  UpdateRoleDto,
} from "@/types/access-control";

import { AssignedUsers } from "./assigned-users-edit";
import { BasicInfo } from "./basic-info-edit";
import { PermissionManagement } from "./permission-management-edit";

interface EditRoleFormProps {
  role: RoleResponseDto;
  staffData: StaffByRoleResponseDto;
  onStaffRefresh: () => void;
}

export function EditRoleForm({
  role,
  staffData,
  onStaffRefresh,
}: EditRoleFormProps) {
  const { staff } = useAuth();
  const [formData, setFormData] = useState({
    name: role.name,
    description: role.description,
    status: role.status,
    permissions: role.permissions,
  });

  const { data: availablePermissions } = useAllPermissions();
  const updateRoleMutation = useUpdateRole();
  const updatePermissionsMutation = useUpdateRolePermissions();

  // Use only active permissions
  const activePermissions =
    availablePermissions?.filter((perm) => perm.status === "Active") ?? [];

  if (!staff?.id) {
    toast.error("User not authenticated");
    return;
  }

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error("Role name is required");
      return;
    }

    // Check for changes
    const basicInfoChanged =
      formData.name !== role.name ||
      formData.description !== role.description ||
      formData.status !== role.status;

    const permissionsChanged =
      JSON.stringify(formData.permissions.map((p) => p.id).sort()) !==
      JSON.stringify(role.permissions.map((p) => p.id).sort());

    if (!basicInfoChanged && !permissionsChanged) {
      toast.info("No changes detected");
      return;
    }

    try {
      // Corrected (Includes status update)
      if (basicInfoChanged) {
        const updateDto: UpdateRoleDto = {
          name: formData.name !== role.name ? formData.name : undefined,
          description:
            formData.description !== role.description
              ? formData.description
              : undefined,
          // Add the status update logic - convert to lowercase
          status: formData.status !== role.status ? (formData.status.toLowerCase() as "active" | "inactive" | "pending") : undefined,
          updatedBy: staff.id,
        };

        (updateRoleMutation.mutateAsync({
          id: role.id,
          data: updateDto,
        }));
      }

      // Update permissions if changed
      if (permissionsChanged) {
        // Filter out any inactive permissions as a safety check
        const activePermissionIds = formData.permissions
          .filter((p) => {
            const permission = activePermissions.find((perm) => perm.id === p.id);
            return permission && permission.status === "Active";
          })
          .map((p) => p.id);

        if (activePermissionIds.length === 0) {
          toast.error("At least one active permission must be selected");
          return;
        }

        updatePermissionsMutation.mutateAsync({
          roleId: role.id,
          data: {
            permissionIds: activePermissionIds,
          },
        });
      }
    } catch (error) {
      console.error("Error updating role:", error);
    }
  };

  const hasChanges = () => {
    const basicInfoChanged =
      formData.name !== role.name ||
      formData.description !== role.description ||
      formData.status !== role.status;

    const permissionsChanged =
      JSON.stringify(formData.permissions.map((p) => p.id).sort()) !==
      JSON.stringify(role.permissions.map((p) => p.id).sort());

    return basicInfoChanged || permissionsChanged;
  };

  return (
    <Tabs defaultValue="basic" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="basic">Basic Information</TabsTrigger>
        <TabsTrigger value="permissions">Permissions</TabsTrigger>
        <TabsTrigger value="users">Assigned Users</TabsTrigger>
      </TabsList>

      <TabsContent value="basic" className="space-y-6">
        <BasicInfo
          formData={formData}
          onFormDataChange={(updates) =>
            setFormData((prev) => ({ ...prev, ...updates }))
          }
        />
      </TabsContent>

      <TabsContent value="permissions" className="space-y-6">
        <PermissionManagement
          formData={formData}
          onFormDataChange={(updates) =>
            setFormData((prev) => ({ ...prev, ...updates }))
          }
          availablePermissions={activePermissions}
        />
      </TabsContent>

      <TabsContent value="users" className="space-y-6">
        <AssignedUsers
          roleId={role.id}
          roleName={staffData.role.name}
          assignedStaffs={staffData.staff}
          userCount={staffData.staffCount}
          onRefresh={onStaffRefresh}
        />
      </TabsContent>

      {/* Submit Button */}
      <div className="flex justify-end pt-6">
        <Button
          onClick={handleSubmit}
          className="min-w-32"
          disabled={
            !hasChanges() ||
            updateRoleMutation.isPending ||
            updatePermissionsMutation.isPending
          }
        >
          <Save className="mr-2 h-4 w-4" />
          {updateRoleMutation.isPending || updatePermissionsMutation.isPending
            ? "Saving..."
            : "Submit Changes"}
        </Button>
      </div>
    </Tabs>
  );
}
