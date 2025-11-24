"use client";

import { Control, UseFormWatch } from "react-hook-form";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import { EditStaffFormData } from "./types";

const permissionOptions = [
  { value: "all_permissions", label: "All Permissions" },
  { value: "user_management", label: "User Management" },
  { value: "transaction_monitoring", label: "Transaction Monitoring" },
  { value: "compliance_review", label: "Compliance Review" },
  { value: "financial_operations", label: "Financial Operations" },
  { value: "system_configuration", label: "System Configuration" },
  { value: "audit_logs", label: "Audit Logs" },
  { value: "customer_support", label: "Customer Support" },
];

interface PermissionsFormProps {
  control: Control<EditStaffFormData>;
  watch: UseFormWatch<EditStaffFormData>;
  handlePermissionChange: (permission: string, checked: boolean) => void;
}

export function PermissionsForm({
  watch,
  handlePermissionChange,
}: PermissionsFormProps) {
  const permissions = watch("permissions");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Permissions</CardTitle>
        <CardDescription>
          Select the permissions this staff member should have
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {permissionOptions.map((permission) => (
            <div key={permission.value} className="flex items-center space-x-2">
              <Checkbox
                id={permission.value}
                checked={permissions.includes(
                  permission.value as EditStaffFormData["permissions"][0]
                )}
                onCheckedChange={(checked) =>
                  handlePermissionChange(permission.value, checked as boolean)
                }
              />
              <label
                htmlFor={permission.value}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                {permission.label}
              </label>
            </div>
          ))}
        </div> */}
        <div className="mt-4">
          <p className="text-sm text-muted-foreground">
            {/* Selected permissions: {permissions.length} */}
          </p>
          {/* {permissions.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {permissions.map((permission) => (
                <Badge key={permission} variant="secondary">
                  {permissionOptions.find((p) => p.value === permission)?.label}
                </Badge>
              ))}
            </div>
          )} */}
        </div>
      </CardContent>
    </Card>
  );
}