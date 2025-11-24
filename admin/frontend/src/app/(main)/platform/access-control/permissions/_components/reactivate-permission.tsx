import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useReactivatePermission } from "@/hooks/access-control/use-permissions";
import { PermissionResponseDto } from "@/types/access-control";

export default function ReactivatePermissionDialog({
  permission,
  open,
  onOpenChange,
}: {
  permission: PermissionResponseDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const reactivatePermissionMutation = useReactivatePermission();

  const handleReactivate = async () => {
    await reactivatePermissionMutation.mutateAsync(permission.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reactivate Permission</DialogTitle>
          <DialogDescription>
            Are you sure you want to reactivate the permission &quot;
            {permission.name}&quot;? This will set the permission status to
            Active.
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
              <span className="text-sm text-muted-foreground">
                Current Status:
              </span>
              <span className="text-sm font-medium">{permission.status}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Value:</span>
              <span className="text-sm font-mono">{permission.value}</span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={reactivatePermissionMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleReactivate}
            disabled={reactivatePermissionMutation.isPending}
          >
            {reactivatePermissionMutation.isPending
              ? "Reactivating..."
              : "Reactivate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
