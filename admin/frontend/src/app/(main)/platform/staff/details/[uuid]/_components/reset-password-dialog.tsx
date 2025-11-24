"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResetStaffPassword } from "@/hooks/use-staff";

interface ResetPasswordDialogProps {
  staffId: string;
}

function ResetPasswordDialog({ staffId }: ResetPasswordDialogProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Mutation hook to reset staff password
  const resetPasswordMutation = useResetStaffPassword(staffId);

  const handleSubmit = () => {
    if (newPassword !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    if (newPassword.length < 12) {
      alert("Password must be at least 12 characters long.");
      return;
    }

    resetPasswordMutation.mutate(
      { newPassword },
      {
        onSuccess: () => {
          // Clear inputs and close on successful API response
          setIsDialogOpen(false);
          setNewPassword("");
          setConfirmPassword("");
        },
        // onError handled by hook/toast
      }
    );
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Reset Password
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Reset Staff Password</DialogTitle>
          <DialogDescription>
            You are resetting the password for staff member {staffId}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="resetNewPassword" className="text-right">
              New Password
            </Label>
            <Input
              id="resetNewPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="resetConfirmPassword" className="text-right">
              Confirm Password
            </Label>
            <Input
              id="resetConfirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={resetPasswordMutation.isPending}
            variant="destructive" // Use destructive variant for the final action
          >
            {resetPasswordMutation.isPending ? "Resetting..." : "Confirm Reset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ResetPasswordDialog;
