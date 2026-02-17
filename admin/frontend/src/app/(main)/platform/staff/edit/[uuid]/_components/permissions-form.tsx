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
  // Note: This component is currently disabled as permissions are managed through roles
  // The form data doesn't include a permissions field in EditStaffFormData

  return (
    <Card>
      <CardHeader>
        <CardTitle>Permissions</CardTitle>
        <CardDescription>
          Permissions are managed through role assignments
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mt-4">
          <p className="text-sm text-muted-foreground">
            Staff permissions are determined by their assigned role. To modify permissions,
            assign a different role or modify the role's permissions in Access Control.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}