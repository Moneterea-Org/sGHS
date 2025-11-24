import { useState } from "react";

import { EllipsisVertical, Eye, Edit, Trash2, CheckCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
            size="icon"
          >
            <EllipsisVertical />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem>
            <Eye className="h-4 w-4 mr-2" />
            View Details
          </DropdownMenuItem>

          {/* Only show edit for non-deprecated permissions */}
          {!isDeprecated && (
            <DropdownMenuItem>
              <Edit className="h-4 w-4 mr-2" />
              Edit Permission
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          {/* Show Reactivate for Inactive or Deprecated permissions */}
          {(isInactive || isDeprecated) && (
            <DropdownMenuItem
              className="text-green-600"
              onClick={() => setReactivateDialogOpen(true)}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Reactivate
            </DropdownMenuItem>
          )}

          {/* Show Deactivate only for Active permissions */}
          {isActive && (
            <DropdownMenuItem
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
              onClick={() => setDeactivateDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Deactivate
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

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
