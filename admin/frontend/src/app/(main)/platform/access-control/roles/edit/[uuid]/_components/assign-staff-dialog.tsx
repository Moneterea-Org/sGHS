"use client";

import { useState, useEffect, useCallback } from "react";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { useAssignRoleToStaff } from "@/hooks/access-control/use-role-assignments";
import { useAllStaff } from "@/hooks/use-staff";

interface AssignStaffDialogProps {
  roleId: string;
  roleName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AssignStaffDialog({
  roleId,
  roleName,
  open,
  onOpenChange,
}: AssignStaffDialogProps) {
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  const { data: staffList = [], isLoading: loadingStaff } = useAllStaff();
  const assignRole = useAssignRoleToStaff();

  // Filter out staff who:
  // 1. Already have this role
  // 2. Are Super Administrators (protected accounts)
  const availableStaff = staffList.filter((staff) => {
    // Skip if already has this role
    if (staff.roleId === roleId) return false;

    // Skip Super Administrators - these are protected accounts
    if (
      staff.role?.name === "Super Administrator" &&
      staff.role.type === "System"
    ) {
      return false;
    }

    return true;
  });

  // Reset selection when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setSelectedStaffId("");
    }
  }, [open]);

  const handleSubmit = useCallback(() => {
    if (!selectedStaffId) return;

    assignRole.mutate({
      staffId: selectedStaffId,
      data: { roleId },
    });
  }, [selectedStaffId, roleId, assignRole]);

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const selectedStaff = availableStaff.find((s) => s.id === selectedStaffId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign User to Role</DialogTitle>
          <DialogDescription>
            Assign a staff member to the <strong>{roleName}</strong> role
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            {loadingStaff ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Select
                value={selectedStaffId}
                onValueChange={setSelectedStaffId}
                disabled={assignRole.isPending}
              >
                <SelectTrigger id="staff">
                  <SelectValue placeholder="Choose a staff member..." />
                </SelectTrigger>
                <SelectContent>
                  {availableStaff.map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      <div className="flex flex-col">
                        <span>
                          {staff.firstName} {staff.lastName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {staff.email} • {staff.department}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {selectedStaff && (
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-sm">
                <div className="font-medium">
                  {selectedStaff.firstName} {selectedStaff.lastName}
                </div>
                <div className="text-muted-foreground">
                  {selectedStaff.email}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {selectedStaff.department} • {selectedStaff.position}
                </div>
                {selectedStaff.role && (
                  <div className="text-xs text-amber-600 mt-1">
                    Current role: {selectedStaff.role.name}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={assignRole.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={assignRole.isPending || !selectedStaffId}
          >
            {assignRole.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Assigning...
              </>
            ) : (
              "Assign Role"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
