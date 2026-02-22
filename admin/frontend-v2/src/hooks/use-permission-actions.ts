"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { permissionsApi, type PermissionSummary } from "@/lib/api/permissions";
import { permissionsQueryKeys } from "@/hooks/use-permissions";
import { ErrorHandler } from "@/lib/errors/handler";

export function useActivatePermission(permissionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => permissionsApi.activate(permissionId),
    onSuccess: (updated) => {
      queryClient.setQueryData<PermissionSummary[]>(permissionsQueryKeys.list(), (old) =>
        old?.map((permission) => (permission.id === permissionId ? updated : permission)) ?? []
        );
      toast.success("Permission activated");
      queryClient.invalidateQueries({ queryKey: permissionsQueryKeys.list() });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Activation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useDeactivatePermission(permissionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => permissionsApi.deactivate(permissionId),
    onSuccess: (updated) => {
      queryClient.setQueryData<PermissionSummary[]>(permissionsQueryKeys.list(), (old) =>
        old?.map((permission) => (permission.id === permissionId ? updated : permission)) ?? []
        );
      toast.success("Permission deactivated");
      queryClient.invalidateQueries({ queryKey: permissionsQueryKeys.list() });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Deactivation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
