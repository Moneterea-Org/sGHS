"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { PermissionMinimalDto } from "@/types/access-control";

interface BasicInfoProps {
  formData: {
    name: string;
    description?: string;
    status: "Active" | "Pending" | "Inactive";
    permissions: PermissionMinimalDto[];
  };
  onFormDataChange: (
    updates: Partial<{
      name: string;
      description?: string;
      status: "Active" | "Pending" | "Inactive";
    }>
  ) => void;
}

export function BasicInfo({ formData, onFormDataChange }: BasicInfoProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Basic Information</CardTitle>
        <CardDescription>
          Update role name, description, and status
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-6 space-y-2">
            <Label htmlFor="name">Role Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => onFormDataChange({ name: e.target.value })}
              placeholder="Enter role name"
            />
          </div>
          <div className="col-span-3 space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) =>
                onFormDataChange({
                  status: value as "Active" | "Inactive" | "Pending",
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
              </SelectContent>
            </Select>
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
      </CardContent>
    </Card>
  );
}
