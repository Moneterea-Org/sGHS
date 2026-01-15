"use client";

import { useState } from "react";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useAllPermissions } from "@/hooks/access-control/use-permissions";
import { useCreateRole } from "@/hooks/access-control/use-roles";
import { AddRoleFormData, RoleResponseDto } from "@/types/access-control";

import { BasicInfo } from "./basic-info";
import { PermissionSelection } from "./permission-selection";

interface AddRoleDialogProps {
  onRoleAdded: (role: RoleResponseDto) => void;
}

export function AddRoleDialog({ onRoleAdded }: AddRoleDialogProps) {
  const { data: availablePermissions } = useAllPermissions();
  const createRoleMutation = useCreateRole();

  // Filter out inactive permissions - only show Active permissions
  const activePermissions = (availablePermissions ?? []).filter(
    (p) => p.status === "Active"
  );

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState<AddRoleFormData>({
    name: "",
    description: "",
    status: "Pending",
    type: "Custom",
    permissions: [] as string[],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Role name is required");
      return;
    }

    if (formData.permissions.length === 0) {
      toast.error("At least one permission must be selected");
      return;
    }

    try {
      // Filter out any inactive permissions as a safety check
      const activePermissionIds = formData.permissions.filter((id) => {
        const permission = activePermissions.find((p) => p.id === id);
        return permission && permission.status === "Active";
      });

      if (activePermissionIds.length === 0) {
        toast.error("At least one active permission must be selected");
        return;
      }

      // Call the backend API to create the role
      const newRole = await createRoleMutation.mutateAsync({
        name: formData.name,
        description: formData.description || undefined,
        permissionIds: activePermissionIds,
      });

      // Notify parent component
      onRoleAdded(newRole);

      // Reset form
      setFormData({
        name: "",
        description: "",
        status: "Pending",
        type: "Custom",
        permissions: [],
      });

      setOpen(false);
    } catch (error) {
      console.error("Role creation error:", error);
    }
  };

  const handleFormDataChange = (updates: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const handlePermissionToggle = (permissionId: string) => {
    setFormData((prev) => {
      const currentPermissions = prev.permissions;
      const isSelected = currentPermissions.includes(permissionId);

      const newPermissions = isSelected
        ? currentPermissions.filter((id) => id !== permissionId)
        : [...currentPermissions, permissionId];

      return {
        ...prev,
        permissions: newPermissions,
      };
    });
  };

  const handleSelectAllResource = (resource: string) => {
    const resourcePermissions = activePermissions
      .filter((p) => resource === "all" || p.resource === resource)
      .map((p) => p.id);

    setFormData((prev) => ({
      ...prev,
      permissions: Array.from(
        new Set([...prev.permissions, ...resourcePermissions])
      ),
    }));
  };

  const handleDeselectAllResource = (resource: string) => {
    const resourcePermissions = activePermissions
      .filter((p) => resource === "all" || p.resource === resource)
      .map((p) => p.id);

    setFormData((prev) => ({
      ...prev,
      permissions: prev.permissions.filter(
        (id) => !resourcePermissions.includes(id)
      ),
    }));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          <span className="hidden lg:inline">Add Role</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Role</DialogTitle>
          <DialogDescription>
            Create a new role and assign permissions for the sGHS platform.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <BasicInfo
            formData={formData}
            onFormDataChange={handleFormDataChange}
            onClearPermissions={() => handleFormDataChange({ permissions: [] })}
            availablePermissions={activePermissions}
          />

          <Separator />

          <PermissionSelection
            availablePermissions={activePermissions}
            selectedPermissions={formData.permissions}
            isSystemRole={formData.type === "System"}
            onPermissionToggle={handlePermissionToggle}
            onSelectAllResource={handleSelectAllResource}
            onDeselectAllResource={handleDeselectAllResource}
          />

          {/* Actions */}
          <div className="flex gap-3 pt-6">
            <Button
              type="submit"
              className="flex-1"
              disabled={createRoleMutation.isPending}
            >
              {createRoleMutation.isPending ? "Creating..." : "Create Role"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={createRoleMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
