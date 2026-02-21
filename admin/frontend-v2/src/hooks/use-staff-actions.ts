"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { authApi, type InitiateStaffRequest } from "@/lib/api/auth";
import { staffApi } from "@/lib/api/staff";
import { staffQueryKeys } from "@/hooks/use-staff-list";
import { ErrorHandler } from "@/lib/errors/handler";

export function useInviteStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InitiateStaffRequest) => authApi.initiateStaff(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.list() });
      toast.success("Invite sent", {
        description: data?.message ?? "Staff invitation email delivered.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Invite failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useActivateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (staffId: string) => staffApi.activate(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.list() });
      toast.success("Staff activated");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Activation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useDeactivateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (staffId: string) => staffApi.deactivate(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.list() });
      toast.success("Staff deactivated");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Deactivation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
