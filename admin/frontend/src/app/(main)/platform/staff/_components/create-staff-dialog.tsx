"use client";

import React, { useState, useMemo, useCallback } from "react";

import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import z from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAllRoles } from "@/hooks/access-control/use-roles";
import { useInitiateStaff } from "@/hooks/use-auth";

const initiateStaffSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  role: z.string().min(1, "Staff Role is required."),
});

type FormData = z.infer<typeof initiateStaffSchema>;

type InitiateStaffDialogProps = {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
};

function InitiateStaffDialog({
  isDialogOpen,
  setIsDialogOpen,
}: InitiateStaffDialogProps) {
  const [initStaffData, setInitStaffData] = useState<FormData>({
    email: "",
    role: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {}
  );

  const {
    data: allRoles,
    isLoading: isLoadingRoles,
    error: rolesError,
  } = useAllRoles();
  const initiateStaffMutation = useInitiateStaff();

  const customRoles = useMemo(() => {
    return allRoles?.filter((role) => role.type === "Custom") ?? [];
  }, [allRoles]);

  const resetState = useCallback(() => {
    setInitStaffData({
      email: "",
      role: "",
    });
    setErrors({});
  }, []);

  const handleInitiateStaff = () => {
    const validationResult = initiateStaffSchema.safeParse(initStaffData);

    if (!validationResult.success) {
      const fieldErrors: Partial<Record<keyof FormData, string>> = {};

      validationResult.error.errors.forEach((err) => {
        if (err.path.length > 0) {
          fieldErrors[err.path[0] as keyof FormData] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});

    const submitData = {
      email: validationResult.data.email,
      roleId: validationResult.data.role,
    };

    initiateStaffMutation.mutate(submitData, {
      onSuccess: () => {
        toast.success(`Invitation sent to ${submitData.email}`);
        setIsDialogOpen(false);
        resetState();
      },
      onError: (err) => {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to send invitation. Please check the email and try again.";

        toast.error(errorMessage);
        setErrors({ email: errorMessage });
      },
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetState();
    }
    setIsDialogOpen(open);
  };

  const formatDepartmentName = (dept: string) => {
    return dept
      .replace(/_/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1">
          <Plus className="size-4" />
          <span className="hidden lg:inline">Add Staff</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create a New Staff Member</DialogTitle>
          <DialogDescription>
            Provide the staff member&apos;s email, role, and department to send an
            invitation link to complete their profile.
          </DialogDescription>
        </DialogHeader>
        <div className="w-full space-y-5 py-2">
          <div className="w-full">
            <Label htmlFor="email">Staff Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter staff email"
              autoFocus
              className="w-full"
              value={initStaffData.email}
              onChange={(e) => {
                setInitStaffData((prev) => ({
                  ...prev,
                  email: e.target.value,
                }));
                if (errors.email)
                  setErrors((prev) => ({ ...prev, email: undefined }));
              }}
            />
            {errors.email && (
              <p className="text-sm text-red-500 mt-1">{errors.email}</p>
            )}
          </div>

          <div className="w-full grid grid-cols-2 gap-4">
            <div className="flex flex-col space-y-2">
              <Label htmlFor="role">Staff Role</Label>
              <Select
                value={initStaffData.role}
                onValueChange={(value) => {
                  setInitStaffData((prev) => ({ ...prev, role: value }));
                  if (errors.role)
                    setErrors((prev) => ({ ...prev, role: undefined }));
                }}
                disabled={isLoadingRoles || customRoles.length === 0}
              >
                <SelectTrigger id="role" className="w-full">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingRoles ? (
                    <SelectItem disabled value="loading">
                      Loading roles...
                    </SelectItem>
                  ) : rolesError ? (
                    <SelectItem disabled value="error">
                      Error loading roles
                    </SelectItem>
                  ) : customRoles.length > 0 ? (
                    customRoles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem disabled value="none">
                      No custom roles available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {errors.role && (
                <p className="text-sm text-red-500 mt-1">{errors.role}</p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="sm:justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleOpenChange.bind(null, false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleInitiateStaff}
            disabled={
              initiateStaffMutation.isPending ||
              !initStaffData.email ||
              !initStaffData.role
            }
          >
            {initiateStaffMutation.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            Send Invitation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default InitiateStaffDialog;
