"use client";

import { useState } from "react";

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
import {
  CreatePermissionDto,
  PermissionResponseDto,
} from "@/types/access-control";

interface CustomPermissionFormProps {
  customPermission: CreatePermissionDto;
  existingPermissions: PermissionResponseDto[];
  onCustomPermissionChange: (updates: Partial<CreatePermissionDto>) => void;
}

// Regex pattern: lowercase letters, numbers, underscores, must have at least one dot
const PERMISSION_VALUE_REGEX = /^[a-z0-9_]+(\.[a-z0-9_]+)+$/;

export function CustomPermissionForm({
  customPermission,
  onCustomPermissionChange,
}: CustomPermissionFormProps) {
  const [valueError, setValueError] = useState<string>("");

  const handleValueChange = (value: string) => {
    onCustomPermissionChange({ value });

    // Validate on change
    if (value && !PERMISSION_VALUE_REGEX.test(value)) {
      setValueError(
        "Value must be in format: resource.action (e.g., staff.create)"
      );
    } else {
      setValueError("");
    }
  };
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Create New Permission</h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="custom-name">Permission Name *</Label>
          <Input
            id="custom-name"
            placeholder="e.g., Approve High-Value Transactions"
            value={customPermission.name}
            onChange={(e) => onCustomPermissionChange({ name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="custom-value">Value *</Label>
          <Input
            id="custom-value"
            placeholder="e.g., staff.transactions.approve"
            value={customPermission.value}
            onChange={(e) => handleValueChange(e.target.value)}
            className={valueError ? "border-red-500" : ""}
          />
          {valueError && <p className="text-sm text-red-500">{valueError}</p>}
          <p className="text-xs text-muted-foreground">
            Format: resource.action (lowercase letters, numbers, underscores,
            and dots only)
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="custom-resource">Resource *</Label>
          <Input
            id="custom-resource"
            placeholder="e.g., transactions"
            value={customPermission.resource}
            onChange={(e) =>
              onCustomPermissionChange({ resource: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="custom-action">Action *</Label>
          <Input
            id="custom-action"
            placeholder="e.g., approve"
            value={customPermission.action}
            onChange={(e) =>
              onCustomPermissionChange({ action: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="custom-category">Category</Label>
          <Select
            value={customPermission.category}
            onValueChange={(value) =>
              onCustomPermissionChange({ category: value })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Compliance Management">
                Compliance Management
              </SelectItem>
              <SelectItem value="Audit Management">Audit Management</SelectItem>
              <SelectItem value="Regulatory Management">
                Regulatory Management
              </SelectItem>
              <SelectItem value="Transaction Management">
                Transaction Management
              </SelectItem>
              <SelectItem value="KYC Management">KYC Management</SelectItem>
              <SelectItem value="AML Management">AML Management</SelectItem>
              <SelectItem value="Risk Management">Risk Management</SelectItem>
              <SelectItem value="System Management">
                System Management
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="custom-risk">Risk Level</Label>
          <Select
            value={customPermission.riskLevel}
            onValueChange={(value: "Low" | "Medium" | "High") =>
              onCustomPermissionChange({ riskLevel: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="col-span-2 space-y-2">
          <Label htmlFor="custom-description">Description</Label>
          <Textarea
            id="custom-description"
            placeholder="Describe what this permission allows..."
            value={customPermission.description}
            onChange={(e) =>
              onCustomPermissionChange({ description: e.target.value })
            }
          />
        </div>
      </div>
    </div>
  );
}
