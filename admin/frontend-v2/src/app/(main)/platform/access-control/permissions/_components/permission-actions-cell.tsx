"use client";

import { useState } from "react";
import { CheckCircle, EllipsisVertical, PauseCircle } from "lucide-react";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { PermissionSummary } from "@/lib/api/permissions";
import { useActivatePermission, useDeactivatePermission } from "@/hooks/use-permission-actions";

export function PermissionActionsCell({ permission }: { permission: PermissionSummary }) {
  const activatePermission = useActivatePermission(permission.id);
  const deactivatePermission = useDeactivatePermission(permission.id);
  const [activateConfirmOpen, setActivateConfirmOpen] = useState(false);
  const [deactivateConfirmOpen, setDeactivateConfirmOpen] = useState(false);

  const status = permission.status?.toLowerCase();
  const isActive = status === "active";
  const isInactive = status === "inactive";
  const isDeprecated = status === "deprecated";
  const isPending = activatePermission.isPending || deactivatePermission.isPending;

  return (
    <div className="flex justify-end">
      <AlertDialog open={activateConfirmOpen} onOpenChange={setActivateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Activate permission</AlertDialogTitle>
            <AlertDialogDescription>
              This will enable the permission and make it available for assignment to roles.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={activatePermission.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={activatePermission.isPending}
              onClick={(event) => {
                event.preventDefault();
                activatePermission.mutate(undefined, { onSuccess: () => setActivateConfirmOpen(false) });
              }}
            >
              {activatePermission.isPending ? "Activating..." : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deactivateConfirmOpen} onOpenChange={setDeactivateConfirmOpen}>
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
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem
              disabled={!isInactive || isPending || isDeprecated}
              onClick={() => setActivateConfirmOpen(true)}
            >
              <CheckCircle />
              Activate
            </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!isActive || isPending || isDeprecated}
                variant="destructive"
              onClick={() => setDeactivateConfirmOpen(true)}
              >
                <PauseCircle />
                Deactivate
              </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate permission</AlertDialogTitle>
            <AlertDialogDescription>
              This will temporarily disable the permission across all roles until it is reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deactivatePermission.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deactivatePermission.isPending}
              onClick={(event) => {
                event.preventDefault();
                deactivatePermission.mutate(undefined, { onSuccess: () => setDeactivateConfirmOpen(false) });
              }}
            >
              {deactivatePermission.isPending ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
