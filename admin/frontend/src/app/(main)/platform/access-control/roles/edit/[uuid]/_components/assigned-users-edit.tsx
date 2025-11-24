"use client";

import { useState, useCallback } from "react";

import { Users, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StaffMinimalDto } from "@/types/access-control";

import { AssignStaffDialog } from "./assign-staff-dialog";
import { BulkAssignStaffDialog } from "./bulk-assign-staff-dialog";

interface AssignedUsersProps {
  roleId: string;
  roleName: string;
  assignedStaffs: StaffMinimalDto[];
  userCount: number;
  onRefresh?: () => void;
}

export function AssignedUsers({
  roleId,
  roleName,
  assignedStaffs,
  userCount,
  onRefresh,
}: AssignedUsersProps) {
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showBulkAssignDialog, setShowBulkAssignDialog] = useState(false);

  // Use useCallback to prevent function recreation
  const handleOpenAssignDialog = useCallback(() => {
    setShowAssignDialog(true);
  }, []);

  const handleCloseAssignDialog = useCallback(() => {
    setShowAssignDialog(false);
  }, []);

  const handleOpenBulkDialog = useCallback(() => {
    setShowBulkAssignDialog(true);
  }, []);

  const handleCloseBulkDialog = useCallback(() => {
    setShowBulkAssignDialog(false);
  }, []);

  const handleSuccess = useCallback(() => {
    if (onRefresh) {
      onRefresh();
    }
  }, [onRefresh]);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Assigned Users</CardTitle>
              <CardDescription>
                Users currently assigned to this role ({userCount} total)
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleOpenAssignDialog}
                size="sm"
                variant="outline"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Assign User
              </Button>
              <Button onClick={handleOpenBulkDialog} size="sm">
                <UserPlus className="h-4 w-4 mr-2" />
                Bulk Assign
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {assignedStaffs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>No users assigned to this role yet.</p>
              <Button
                variant="link"
                onClick={handleOpenAssignDialog}
                className="mt-2"
              >
                Assign your first user
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {assignedStaffs.map((staff) => (
                <div
                  key={staff.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <Users className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">
                        {staff.firstName} {staff.lastName}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {staff.email}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {staff.department}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">
                      Assigned{" "}
                      {staff.assignedAt
                        ? new Date(staff.assignedAt).toLocaleDateString("en-GB")
                        : "N/A"}
                    </div>
                    {staff.assignerName && (
                      <div className="text-xs text-muted-foreground">
                        by {staff.assignerName}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AssignStaffDialog
        roleId={roleId}
        roleName={roleName}
        open={showAssignDialog}
        onOpenChange={setShowAssignDialog}
        onSuccess={handleSuccess}
      />

      <BulkAssignStaffDialog
        roleId={roleId}
        roleName={roleName}
        open={showBulkAssignDialog}
        onOpenChange={setShowBulkAssignDialog}
        onSuccess={handleSuccess}
      />
    </>
  );
}
