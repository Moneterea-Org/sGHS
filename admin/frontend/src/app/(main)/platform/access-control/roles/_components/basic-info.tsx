"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AddRoleFormData, PermissionResponseDto } from "@/types/access-control";

interface BasicInfoProps {
  formData: AddRoleFormData;
  onFormDataChange: (updates: Partial<BasicInfoProps["formData"]>) => void;
  onClearPermissions: () => void;
  availablePermissions: PermissionResponseDto[] | undefined;
}

export function BasicInfo({
  formData,
  onFormDataChange,
  onClearPermissions,
  availablePermissions,
}: BasicInfoProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium">Basic Information</h3>
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-6 space-y-2">
          <Label htmlFor="name">Role Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => onFormDataChange({ name: e.target.value })}
            placeholder="Enter role name"
            required
          />
        </div>
        <div className="col-span-3 space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={formData.status}
            onValueChange={(value) =>
              onFormDataChange({
                status: value as BasicInfoProps["formData"]["status"],
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-3 space-y-2">
          <Label>Clear Fields</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearPermissions}
            disabled={formData.type === "System"}
            className="w-full"
          >
            Clear All
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => onFormDataChange({ description: e.target.value })}
          placeholder="Enter role description"
          rows={3}
        />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="isSystemRole"
          checked={formData.type === "System"}
          onCheckedChange={(checked) => {
            const isSystemRole = checked as boolean;
            onFormDataChange({
              type: isSystemRole ? "System" : "Custom",
              permissions: isSystemRole
                ? (availablePermissions?.map((p) => p.id) ?? [])
                : [],
            });
          }}
        />
        <Label htmlFor="isSystemRole">System Role</Label>
      </div>
    </div>
  );
}
