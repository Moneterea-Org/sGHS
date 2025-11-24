"use client";

import { useState } from "react";

import { AlertTriangle, Trash2 } from "lucide-react";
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
import { useDeleteRole } from "@/hooks/access-control/use-roles";
import { RoleResponseDto } from "@/types/access-control";

interface DeleteRoleDialogProps {
  role: RoleResponseDto;
  children: React.ReactNode;
}

export function DeleteRoleDialog({ role, children }: DeleteRoleDialogProps) {
  const [open, setOpen] = useState(false);
  const userCount = role.count?.staff ?? 0;
  const isSystemRole = role.type === "System";

  const { mutateAsync, isPending } = useDeleteRole();

  const handleDelete = async () => {
    if (isPending) return;

    if (userCount > 0) {
      toast.error(
        `Cannot delete role "${role.name}". ${userCount} users are currently assigned to this role. Please reassign users first.`,
      );
      return;
    }

    if (isSystemRole) {
      toast.error(
        `Cannot delete system role "${role.name}". System roles are protected and cannot be deleted.`,
      );
      return;
    }

    try {
      await mutateAsync(role.id);
      setOpen(false);
    } catch {
      // Errors are handled by toast in the hook
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Delete Role
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete the role{" "}
            <strong>&ldquo;{role.name}&rdquo;</strong>?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-muted p-3 space-y-1">
            <div className="text-sm font-medium">Role Details:</div>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                • <strong>Name:</strong> {role.name}
              </li>
              <li>
                • <strong>Description:</strong>{" "}
                {role.description ?? "No description"}
              </li>
              <li>
                • <strong>Type:</strong>{" "}
                {role.type === "System" ? "System Role" : "Custom Role"}
              </li>
              <li>
                • <strong>Users Assigned:</strong> {userCount}
              </li>
              <li>
                • <strong>Permissions:</strong> {role.permissions.length}
              </li>
            </ul>
          </div>

          {isSystemRole && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3">
              <div className="text-sm text-destructive font-medium">
                Warning: This is a system role and cannot be deleted.
              </div>
              <div className="text-sm text-destructive/80 mt-1">
                System roles are protected and essential for platform operation.
              </div>
            </div>
          )}

          {!isSystemRole && userCount === 0 && (
            <div className="rounded-md border p-3">
              <div className="text-sm font-medium">
                Multisig Confirmation Required
              </div>
              <div className="text-sm mt-1">
                This action requires approval from at least 2 additional
                administrators due to sGHS security protocols. A confirmation
                request will be sent to the governance committee.
              </div>
              <div className="text-sm text-muted-foreground">
                This action cannot be undone. All permissions associated with
                this role will be lost.
              </div>
            </div>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={userCount > 0 || isSystemRole || isPending}
            className={`${
              userCount > 0 || isSystemRole || isPending
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            }`}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {isPending
              ? "Deleting..."
              : userCount > 0
                ? "Cannot Delete (Users Assigned)"
                : isSystemRole
                  ? "Cannot Delete (System Role)"
                  : "Delete Role"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
