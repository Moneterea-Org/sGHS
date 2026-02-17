"use client";

import { useState } from "react";

import { Shield } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PermissionResponseDto, RoleFormData } from "@/types/access-control";

interface PermissionManagementProps {
  formData: RoleFormData;
  onFormDataChange: (updates: Pick<RoleFormData, "permissions">) => void;
  availablePermissions?: PermissionResponseDto[];
}

export function PermissionManagement({
  formData,
  onFormDataChange,
  availablePermissions,
}: PermissionManagementProps) {
  const [selectedResource, setSelectedResource] = useState<string>("all");

  const safeAvailablePermissions = availablePermissions ?? [];

  const resources = Array.from(
    new Set(safeAvailablePermissions.map((p) => p.resource))
  );

  const filteredPermissions = safeAvailablePermissions.filter(
    (permission) =>
      selectedResource === "all" || permission.resource === selectedResource
  );

  const handlePermissionToggle = (permissionId: string, checked: boolean) => {
    const permissionObj = availablePermissions!.find(
      (p) => p.id === permissionId
    );
    if (!permissionObj) return;

    if (checked) {
      onFormDataChange({
        permissions: [...formData.permissions, permissionObj],
      });
    } else {
      onFormDataChange({
        permissions: formData.permissions.filter((perm) =>
          typeof perm === "string"
            ? perm !== permissionId
            : perm.id !== permissionId
        ),
      });
    }
  };

  const handleResourceToggle = (resource: string, checked: boolean) => {
    const resourcePermissions = (availablePermissions ?? [])
      .filter((p) => p.resource === resource)
      .map((p) => p.id);

    if (checked) {
      // Add all permissions for this resource
      onFormDataChange({
        permissions: [
          ...formData.permissions,
          ...availablePermissions!.filter(
            (p) =>
              p.resource === resource &&
              !formData.permissions.some((perm) =>
                typeof perm === "string" ? perm === p.id : perm.id === p.id
              )
          ),
        ],
      });
    } else {
      // Remove all permissions for this resource
      onFormDataChange({
        permissions: formData.permissions.filter((perm) =>
          typeof perm === "string"
            ? !resourcePermissions.includes(perm)
            : !resourcePermissions.includes(perm.id)
        ),
      });
    }
  };

  const isResourceFullySelected = (resource: string) => {
    const resourcePermissions = (availablePermissions ?? [])
      .filter((p) => p.resource === resource)
      .map((p) => p.id);
    return resourcePermissions.every((id) =>
      formData.permissions.some((perm) =>
        typeof perm === "string" ? perm === id : perm.id === id
      )
    );
  };

  const isResourcePartiallySelected = (resource: string) => {
    const resourcePermissions = (availablePermissions ?? [])
      .filter((p) => p.resource === resource)
      .map((p) => p.id);
    const selectedCount = resourcePermissions.filter((id) =>
      formData.permissions.some(
        (perm) =>
          (typeof perm === "string" && perm === id) ||
          (typeof perm === "object" && "id" in perm && perm.id === id)
      )
    ).length;
    return selectedCount > 0 && selectedCount < resourcePermissions.length;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Permission Management
        </CardTitle>
        <CardDescription>
          Manage role permissions and access controls
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Resource Filter */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Filter by Resource</label>
          <Select value={selectedResource} onValueChange={setSelectedResource}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resources</SelectItem>
              {resources.map((resource) => (
                <SelectItem key={resource} value={resource}>
                  {resource}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Resource-level Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Resources</h4>
            <Badge variant="secondary">
              {formData.permissions.length} permissions selected
            </Badge>
          </div>
          <div className="grid gap-2">
            {resources.map((resource) => {
              const resourcePermissions = (availablePermissions ?? []).filter(
                (p) => p.resource === resource
              );
              const isFullySelected = isResourceFullySelected(resource);
              const isPartiallySelected = isResourcePartiallySelected(resource);

              return (
                <div
                  key={resource}
                  className="flex items-center space-x-2 p-2 border rounded"
                >
                  <Checkbox
                    id={`resource-${resource}`}
                    checked={isFullySelected}
                    ref={(el) => {
                      if (el && "indeterminate" in el) {
                        (el as HTMLInputElement).indeterminate =
                          isPartiallySelected;
                      }
                    }}
                    onCheckedChange={(checked) =>
                      handleResourceToggle(resource, checked as boolean)
                    }
                  />
                  <label
                    htmlFor={`resource-${resource}`}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="font-medium">{resource}</div>
                    <div className="text-sm text-muted-foreground">
                      {resourcePermissions.length} permissions
                    </div>
                  </label>
                </div>
              );
            })}
          </div>
        </div>

        {/* Individual Permissions */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Individual Permissions</h4>
          <div className="grid gap-2 max-h-60 overflow-y-auto">
            {filteredPermissions.map((permission) => (
              <div
                key={permission.id}
                className="flex items-start space-x-2 p-2 border rounded"
              >
                <Checkbox
                  id={permission.id}
                  checked={formData.permissions.some(
                    (perm) =>
                      (typeof perm === "string" && perm === permission.id) ||
                      (typeof perm === "object" &&
                        "id" in perm &&
                        perm.id === permission.id)
                  )}
                  onCheckedChange={(checked) =>
                    handlePermissionToggle(permission.id, checked as boolean)
                  }
                />
                <label
                  htmlFor={permission.id}
                  className="flex-1 cursor-pointer"
                >
                  <div className="font-medium">{permission.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {permission.description}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {permission.resource}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {permission.action}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {permission.category}
                    </Badge>
                  </div>
                </label>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
