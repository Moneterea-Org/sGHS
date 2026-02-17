"use client";

import { useState } from "react";

import { Copy, Users, Shield } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RoleResponseDto } from "@/types/access-control";

interface DuplicateRoleDialogProps {
  role: RoleResponseDto;
  onDuplicate: (newRole: RoleResponseDto) => void;
  children: React.ReactNode;
}

export function DuplicateRoleDialog({
  role,
  onDuplicate,
  children,
}: DuplicateRoleDialogProps) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: `${role.name} (Copy)`,
    description: role.description ?? "",
    copyUsers: false,
    copyPermissions: true,
  });

  const handleDuplicate = () => {
    if (!formData.name.trim()) {
      toast.error("Role name is required");
      return;
    }

    // Initiate multisig duplication process
    toast.promise(
      new Promise<void>((resolve, reject) => {
        console.log("Initiating multisig duplication for role:", role.name);
        // Simulate multisig workflow
        setTimeout(() => {
          // In a real implementation, this would:
          // 1. Create a multisig transaction for role duplication
          // 2. Send notifications to governance committee
          // 3. Wait for required approvals
          // 4. Execute duplication after approvals

          // Simulate approval process
          setTimeout(() => {
            const newRole: RoleResponseDto = {
              id: `role-${Date.now()}`,
              name: formData.name,
              description: formData.description || undefined,
              type: "Custom",
              status: "Pending",
              permissions: formData.copyPermissions ? role.permissions : [],
              staff: formData.copyUsers ? role.staff : [],
              count: {
                staff: formData.copyUsers ? (role.count?.staff ?? 0) : 0,
                permissions: formData.copyPermissions
                  ? role.permissions?.length ?? 0
                  : 0,
              },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            onDuplicate(newRole);
            resolve();
          }, 2000);
        }, 1000);
      }),
      {
        loading: `Initiating multisig duplication for role "${role.name}"...`,
        success: `Role "${formData.name}" created successfully after multisig approval`,
        error: `Failed to duplicate role "${role.name}" - multisig approval required`,
      },
    );

    setOpen(false);
  };

  const handleReset = () => {
    setFormData({
      name: `${role.name} (Copy)`,
      description: role.description ?? "",
      copyUsers: false,
      copyPermissions: true,
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Copy className="h-5 w-5 text-primary" />
            Duplicate Role
          </AlertDialogTitle>
          <AlertDialogDescription>
            Create a copy of the role <strong>&ldquo;{role.name}&rdquo;</strong>
            .
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          {/* Original Role Information */}
          <div className="rounded-md bg-muted p-3 space-y-1">
            <div className="text-sm font-medium">Original Role Details:</div>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                • <strong>Name:</strong> {role.name}
              </li>
              <li>
                • <strong>Description:</strong> {role.description ?? "No description"}
              </li>
              <li>
                • <strong>Type:</strong>{" "}
                {role.type === "System" ? "System Role" : "Custom Role"}
              </li>
              <li>
                • <strong>Users Assigned:</strong> {role.count?.staff ?? 0}
              </li>
              <li>
                • <strong>Permissions:</strong> {role.permissions?.length ?? 0}
              </li>
            </ul>
          </div>

          {/* New Role Configuration */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newName">New Role Name *</Label>
              <Input
                id="newName"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Enter new role name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newDescription">Description</Label>
              <Textarea
                id="newDescription"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Enter role description"
                rows={3}
              />
            </div>

            {/* Copy Options */}
            <div className="space-y-3">
              <div className="text-sm font-medium">Copy Options:</div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="copyPermissions"
                  checked={formData.copyPermissions}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      copyPermissions: checked as boolean,
                    }))
                  }
                />
                <Label
                  htmlFor="copyPermissions"
                  className="flex items-center gap-2"
                >
                  <Shield className="h-4 w-4" />
                  Copy all permissions ({role.permissions?.length ?? 0} permissions)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="copyUsers"
                  checked={formData.copyUsers}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      copyUsers: checked as boolean,
                    }))
                  }
                />
                <Label htmlFor="copyUsers" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Copy user assignments ({role.count?.staff ?? 0} users)
                </Label>
              </div>
            </div>
          </div>

          {/* Multisig Notice */}
          <div className="rounded-md border p-3">
            <div className="text-sm font-medium">
              🔐 Multisig Confirmation Required
            </div>
            <div className="text-sm mt-1">
              This action requires approval from at least 2 additional
              administrators due to sGHS security protocols. A confirmation
              request will be sent to the governance committee.
            </div>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleReset}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDuplicate}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Copy className="mr-2 h-4 w-4" />
            Duplicate Role
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}