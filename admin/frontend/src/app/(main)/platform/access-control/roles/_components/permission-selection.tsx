"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PermissionResponseDto } from "@/types/access-control";

interface PermissionSelectionProps {
  availablePermissions: PermissionResponseDto[] | undefined;
  selectedPermissions: string[];
  isSystemRole: boolean;
  onPermissionToggle: (permissionId: string) => void;
  onSelectAllResource: (resource: string) => void;
  onDeselectAllResource: (resource: string) => void;
}

export function PermissionSelection({
  availablePermissions,
  selectedPermissions,
  isSystemRole,
  onPermissionToggle,
  onSelectAllResource,
  onDeselectAllResource,
}: PermissionSelectionProps) {
  const [selectedResource, setSelectedResource] = useState<string>("all");

  const resources = Array.from(
    new Set((availablePermissions ?? []).map((p) => p.resource))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div>
          <h3 className="text-lg font-medium">Permission Assignment</h3>
          <p className="text-sm text-muted-foreground">
            Select the permissions this role should have access to
          </p>
        </div>

        {/* Stats Row */}
        <div className="flex items-center gap-3">
          {isSystemRole && (
            <Badge variant="default" className="text-xs">
              System Role - All Permissions
            </Badge>
          )}
          <div className="text-sm text-muted-foreground">
            <span className="font-medium">{selectedPermissions.length}</span> of{" "}
            <span className="font-medium">
              {availablePermissions ? availablePermissions.length : 0}
            </span>{" "}
            permissions selected
          </div>
        </div>
      </div>

      {/* Resource Filter */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Filter by Resource</Label>
        <Select value={selectedResource} onValueChange={setSelectedResource}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              All Resources (
              {availablePermissions ? availablePermissions.length : 0})
            </SelectItem>
            {resources.map((resource) => {
              const count = availablePermissions
                ? availablePermissions.filter((p) => p.resource === resource)
                    .length
                : 0;
              return (
                <SelectItem key={resource} value={resource}>
                  {resource.charAt(0).toUpperCase() + resource.slice(1)} (
                  {count})
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {/* Permission Selection */}
      <div className="space-y-4">
        {resources.map((resource) => {
          const resourcePermissions = availablePermissions
            ? availablePermissions.filter((p) => p.resource === resource)
            : [];
          const selectedCount = resourcePermissions.filter((p) =>
            selectedPermissions.includes(p.id)
          ).length;
          const isAllSelected = selectedCount === resourcePermissions.length;

          if (selectedResource !== "all" && selectedResource !== resource)
            return null;

          return (
            <div key={resource} className="border rounded-lg p-4 space-y-3">
              {/* Resource Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h4 className="font-medium capitalize text-base">
                    {resource}
                  </h4>
                  <Badge variant="secondary" className="text-xs">
                    {selectedCount}/{resourcePermissions.length}
                  </Badge>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    isAllSelected
                      ? onDeselectAllResource(resource)
                      : onSelectAllResource(resource)
                  }
                  disabled={isSystemRole}
                >
                  {isAllSelected ? "Deselect All" : "Select All"}
                </Button>
              </div>

              {/* Permissions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {resourcePermissions.map((permission) => (
                  <div
                    key={permission.id}
                    className={`flex items-center space-x-3 p-3 rounded-md border transition-colors ${
                      selectedPermissions.includes(permission.id)
                        ? "bg-accent border-accent-foreground/20"
                        : "bg-background border-border hover:bg-accent/50"
                    } ${isSystemRole ? "opacity-60" : ""}`}
                  >
                    <Checkbox
                      key={permission.id}
                      id={permission.id}
                      checked={selectedPermissions.includes(permission.id)}
                      onCheckedChange={() => onPermissionToggle(permission.id)}
                      disabled={isSystemRole}
                      className="mt-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Label
                        htmlFor={permission.id}
                        className={`text-sm font-medium cursor-pointer ${
                          isSystemRole ? "text-muted-foreground" : ""
                        }`}
                      >
                        {permission.name}
                      </Label>
                      <div className="text-xs text-muted-foreground mt-1">
                        {permission.action} • {permission.resource}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
