"use client";

import { useState, useEffect } from "react";

import { Loader2, Check, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useBulkAssignRole } from "@/hooks/access-control/use-role-assignments";
import { useAllStaff } from "@/hooks/use-staff";

interface BulkAssignStaffDialogProps {
  roleId: string;
  roleName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface BulkAssignResult {
  role: {
    id: string;
    name: string;
  };
  results: {
    total: number;
    successful: number;
    failed: number;
    successfulIds: string[];
    failures: Array<{
      staffId: string;
      reason: string;
    }>;
  };
  message: string;
}

export function BulkAssignStaffDialog({
  roleId,
  roleName,
  open,
  onOpenChange,
  onSuccess,
}: BulkAssignStaffDialogProps) {
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [result, setResult] = useState<BulkAssignResult | null>(null);

  const { data: allStaffData = [], isLoading: loadingStaff } = useAllStaff();
  const bulkAssign = useBulkAssignRole();

  // Filter available staff
  const availableStaff = allStaffData.filter((staff) => {
    // Skip if already has this role
    if (staff.roleId === roleId) return false;

    // Skip Super Administrators - these are protected accounts
    if (
      staff.role?.name === "Super Administrator" &&
      staff.role?.type === "System"
    ) {
      return false;
    }

    return true;
  });

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedStaffIds([]);
      setResult(null);
    }
  }, [open]);

  const handleToggleStaff = (staffId: string) => {
    setSelectedStaffIds((prev) =>
      prev.includes(staffId)
        ? prev.filter((id) => id !== staffId)
        : [...prev, staffId]
    );
  };

  const handleToggleAll = () => {
    if (selectedStaffIds.length === availableStaff.length) {
      setSelectedStaffIds([]);
    } else {
      setSelectedStaffIds(availableStaff.map((s) => s.id));
    }
  };

  const handleSubmit = async () => {
    if (selectedStaffIds.length === 0) {
      toast.error("Please select at least one staff member");
      return;
    }

    try {
      const data = await bulkAssign.mutateAsync({
        roleId,
        staffIds: selectedStaffIds,
      });

      setResult(data);

      // Auto-close if all succeeded
      if (data.results.failed === 0) {
        setTimeout(() => {
          onOpenChange(false);
          if (onSuccess) {
            setTimeout(onSuccess, 100);
          }
        }, 1500);
      }
    } catch (error) {
      // Error already handled by mutation hook
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    if (result && result.results.successful > 0 && onSuccess) {
      setTimeout(onSuccess, 100);
    }
  };

  // Don't render if not open
  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bulk Assign Users to Role</DialogTitle>
          <DialogDescription>
            Assign multiple staff members to the <strong>{roleName}</strong>{" "}
            role at once
          </DialogDescription>
        </DialogHeader>

        {!result ? (
          <>
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between px-4 py-2 bg-muted rounded-lg">
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={
                      selectedStaffIds.length === availableStaff.length &&
                      availableStaff.length > 0
                    }
                    onCheckedChange={handleToggleAll}
                    disabled={loadingStaff}
                  />
                  <span className="text-sm font-medium">Select All</span>
                </div>
                <Badge variant="secondary">
                  {selectedStaffIds.length} selected
                </Badge>
              </div>

              {loadingStaff ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : availableStaff.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                  <p>
                    No available staff members. All staff are either already
                    assigned to this role or are protected accounts.
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-2">
                    {availableStaff.map((staff) => (
                      <div
                        key={staff.id}
                        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                        onClick={() => handleToggleStaff(staff.id)}
                      >
                        <Checkbox
                          checked={selectedStaffIds.includes(staff.id)}
                          onCheckedChange={() => handleToggleStaff(staff.id)}
                        />
                        <div className="flex-1">
                          <div className="font-medium">
                            {staff.firstName} {staff.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {staff.email}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {staff.department} • {staff.position}
                          </div>
                        </div>
                        {staff.role && (
                          <Badge variant="outline" className="text-xs">
                            {staff.role.name}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={bulkAssign.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={bulkAssign.isPending || selectedStaffIds.length === 0}
              >
                {bulkAssign.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  `Assign to ${selectedStaffIds.length} Staff`
                )}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="space-y-4 py-4">
              <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                  <Check className="h-5 w-5" />
                  <div>
                    <p className="font-medium">
                      Successfully assigned: {result.results.successful}
                    </p>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      {result.results.successful} staff members now have the{" "}
                      {roleName} role
                    </p>
                  </div>
                </div>
              </div>

              {result.results.failed > 0 && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <div className="flex items-start gap-2 text-amber-800 dark:text-amber-200">
                    <X className="h-5 w-5 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium mb-2">
                        Failed: {result.results.failed}
                      </p>
                      <ScrollArea className="h-24">
                        <div className="space-y-1">
                          {result.results.failures.map((failure, index) => (
                            <div
                              key={index}
                              className="text-sm text-amber-700 dark:text-amber-300"
                            >
                              Staff ID {failure.staffId}: {failure.reason}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" onClick={handleClose} className="w-full">
                Close
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
