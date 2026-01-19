"use client";

import { useMemo, useState } from "react";
import { Copy, EllipsisVertical, Pencil, Trash2 } from "lucide-react";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RoleFormDialog } from "./role-form-dialog";
import type { RoleSummary } from "@/lib/api/roles";
import { useCreateRole, useDeleteRole } from "@/hooks/use-role-actions";

export function RoleActionsCell({ role }: { role: RoleSummary }) {
  const createRole = useCreateRole();
  const deleteRole = useDeleteRole(role.id);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const isSystemRole = role.type?.toLowerCase() === "system";
  const isPending = createRole.isPending || deleteRole.isPending;

  const duplicatePayload = useMemo(
    () => ({
      name: `${role.name} Copy`,
      description: role.description,
      type: role.type as "System" | "Custom",
      status: role.status as "Active" | "Pending" | "Inactive",
    }),
    [role]
  );

  return (
    <div className="flex justify-end">
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex size-8 text-muted-foreground data-[state=open]:bg-muted"
              size="icon"
            >
              <EllipsisVertical />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <RoleFormDialog
              mode="edit"
              role={role}
              trigger={
                <DropdownMenuItem disabled={isSystemRole || isPending}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              }
            />
            <DropdownMenuItem
              disabled={isPending}
              onClick={() => createRole.mutate(duplicatePayload)}
            >
              <Copy />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <AlertDialogTrigger asChild>
              <DropdownMenuItem disabled={isSystemRole || isPending} variant="destructive">
                <Trash2 />
                Delete
              </DropdownMenuItem>
            </AlertDialogTrigger>
          </DropdownMenuContent>
        </DropdownMenu>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete role</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the role and removes its assignments. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteRole.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteRole.isPending}
              onClick={(event) => {
                event.preventDefault();
                deleteRole.mutate(undefined, { onSuccess: () => setDeleteOpen(false) });
              }}
            >
              {deleteRole.isPending ? "Deleting..." : "Delete role"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
