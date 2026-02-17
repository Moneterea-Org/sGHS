import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActivatePermission } from "@/hooks/access-control/use-permissions";
import { PermissionResponseDto } from "@/types/access-control";

export default function ActivatePermissionDialog({
  permission,
  open,
  onOpenChange,
}: {
  permission: PermissionResponseDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const activatePermissionMutation = useActivatePermission();

  const handleActivate = async () => {
    try {
      await activatePermissionMutation.mutateAsync(permission.id);
      onOpenChange(false);
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message ?? error?.message;
      console.error(errorMessage ?? "Failed to activate permission");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Activate Permission</DialogTitle>
          <DialogDescription>
            Approve and activate the pending permission &quot;{permission.name}
            This will make it available for assignment to roles.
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
              <span className="text-sm text-muted-foreground">Risk Level:</span>
              <span className="text-sm font-medium">
                {permission.riskLevel}
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={activatePermissionMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleActivate}
            disabled={activatePermissionMutation.isPending}
          >
            {activatePermissionMutation.isPending
              ? "Activating..."
              : "Activate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
