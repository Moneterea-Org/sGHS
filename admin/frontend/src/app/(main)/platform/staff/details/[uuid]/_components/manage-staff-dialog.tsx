"use client";

import { useState } from "react";

import Link from "next/link";

import { UserCog, Lock, UserCheck, Trash2, Edit } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useActivateStaffMember,
  useDeactivateStaffMember,
  useResetStaffPassword,
} from "@/hooks/use-staff";
import { Staff } from "@/types/staff";

interface ManageStaffDialogProps {
  staffDetails: Staff;
  uuid: string;
}

export function ManageStaffDialog({
  staffDetails,
  uuid,
}: ManageStaffDialogProps) {
  const [manageDialogOpen, setManageDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  const useDeactivateStaffMutation = useDeactivateStaffMember(uuid);
  const useActivateStaffMutation = useActivateStaffMember(uuid);
  const useResetStaffPasswordMutation = useResetStaffPassword(uuid);

  const handleResetPassword = () => {
    useResetStaffPasswordMutation.mutate(
      { newPassword },
      {
        onSuccess: () => {
          setResetPasswordDialogOpen(false);
          setManageDialogOpen(false);
          setNewPassword("");
        },
      }
    );
  };

  const handleActivateUser = () => {
    useActivateStaffMutation.mutate(undefined, {
      onSuccess: () => {
        setManageDialogOpen(false);
      },
    });
  };

  const handleDeactivateUser = () => {
    useDeactivateStaffMutation.mutate(undefined, {
      onSuccess: () => {
        setDeleteDialogOpen(false);
        setManageDialogOpen(false);
      },
    });
  };

  return (
    <>
      <Dialog open={manageDialogOpen} onOpenChange={setManageDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <UserCog className="h-4 w-4 mr-2" />
            Manage User
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Manage User</DialogTitle>
            <DialogDescription>
              Manage {staffDetails.firstName} {staffDetails.lastName}&apos;s
              account
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-3">
              <p className="text-sm font-medium">Administrative Actions</p>

              <Button
                variant="outline"
                className="w-full justify-start"
                asChild
              >
                <Link href={`/platform/staff/edit/${uuid}`}>
                  <Edit className="h-4 w-4 mr-2" />
                  Update Staff Profile
                </Link>
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setResetPasswordDialogOpen(true)}
              >
                <Lock className="h-4 w-4 mr-2" />
                Reset Password
              </Button>

              {staffDetails.status !== "active" ? (
                <Button
                  variant="outline"
                  className="w-full justify-start text-green-600 hover:text-green-700"
                  onClick={handleActivateUser}
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  Activate Staff
                </Button>
              ) : (
                <Button
                  variant="outline"
                  className="w-full justify-start text-destructive hover:text-destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Deactivate Staff
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={resetPasswordDialogOpen}
        onOpenChange={setResetPasswordDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Password</AlertDialogTitle>
            <AlertDialogDescription>
              Enter a new password for {staffDetails.firstName}{" "}
              {staffDetails.lastName}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="newPassword">New Password</Label>
            <Input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="mt-2"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetPassword}>
              Reset Password
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Staff Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate {staffDetails.firstName}{" "}
              {staffDetails.lastName}? This action can be reversed by
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivateUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
