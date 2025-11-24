import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeactivatePermission } from "@/hooks/access-control/use-permissions";
import { PermissionResponseDto } from "@/types/access-control";

const DeactivatePermissionDialog = ({
  permission,
  open,
  onOpenChange,
}: {
  permission: PermissionResponseDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const deletePermissionMutation = useDeactivatePermission();

  const handleDelete = async () => {
    await deletePermissionMutation.mutateAsync(permission.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate Permission</DialogTitle>
          <DialogDescription>
            Are you sure you want to deactivate the permission &quot;
            {permission.name}&quot;? This action will set the permission status
            to Inactive.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Permission Name:
              </span>
              <span className="text-sm font-medium">{permission.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Value:</span>
              <span className="text-sm font-mono">{permission.value}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Assigned Roles:
              </span>
              <span className="text-sm font-medium">
                {permission.assignedRoleCount ?? 0} roles
              </span>
            </div>
          </div>
          {(permission.assignedRoleCount ?? 0) > 0 && (
            <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-md border border-yellow-200 dark:border-yellow-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-500 mt-0.5 shrink-0" />
                <p className="text-xs text-yellow-800 dark:text-yellow-200">
                  This permission is currently assigned to{" "}
                  {permission.assignedRoleCount} role(s). Deactivating it may
                  affect users with these roles.
                </p>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deletePermissionMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deletePermissionMutation.isPending}
          >
            {deletePermissionMutation.isPending
              ? "Deactivating..."
              : "Deactivate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeactivatePermissionDialog;
