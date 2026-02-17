import { useState } from "react";

import { Trash2, CheckCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PermissionResponseDto } from "@/types/access-control";

import ActivatePermissionDialog from "./activate-permission";
import DeactivatePermissionDialog from "./deactivate-permission";
import ReactivatePermissionDialog from "./reactivate-permission";

export const ActionsCell = ({
  permission,
}: {
  permission: PermissionResponseDto;
}) => {
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [reactivateDialogOpen, setReactivateDialogOpen] = useState(false);
  const [activateDialogOpen, setActivateDialogOpen] = useState(false);

  const isActive = permission.status === "Active";
  const isInactive = permission.status === "Inactive";
  const isDeprecated = permission.status === "Deprecated";

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Core action button - Deactivate for Active permissions */}
        {isActive && (
          <Button
            variant="outline"
            size="sm"
            className="h-8"
            onClick={() => setDeactivateDialogOpen(true)}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Deactivate
          </Button>
        )}

        {/* Core action button - Reactivate for Inactive or Deprecated permissions */}
        {(isInactive || isDeprecated) && (
          <Button
            variant="outline"
            size="sm"
            className="h-8"
            onClick={() => setReactivateDialogOpen(true)}
          >
            <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
            Reactivate
          </Button>
        )}
      </div>

      {/* Deactivate Dialog */}
      <DeactivatePermissionDialog
        permission={permission}
        open={deactivateDialogOpen}
        onOpenChange={setDeactivateDialogOpen}
      />

      {/* Reactivate Dialog */}
      <ReactivatePermissionDialog
        permission={permission}
        open={reactivateDialogOpen}
        onOpenChange={setReactivateDialogOpen}
      />

      {/* Activate Dialog */}
      <ActivatePermissionDialog
        permission={permission}
        open={activateDialogOpen}
        onOpenChange={setActivateDialogOpen}
      />
    </>
  );
};
