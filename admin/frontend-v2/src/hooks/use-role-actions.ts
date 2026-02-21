"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { rolesApi, type CreateRoleRequest, type RoleSummary, type UpdateRoleRequest } from "@/lib/api/roles";
import { rolesQueryKeys } from "@/hooks/use-roles";
import { ErrorHandler } from "@/lib/errors/handler";

export function useCreateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRoleRequest) => rolesApi.create(payload),
    onSuccess: (newRole) => {
      queryClient.setQueryData<RoleSummary[]>(rolesQueryKeys.list(), (old) => [...(old ?? []), newRole]);
      toast.success("Role created");
      queryClient.invalidateQueries({ queryKey: rolesQueryKeys.list() });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Create failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useUpdateRole(roleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateRoleRequest) => rolesApi.update(roleId, payload),
    onSuccess: (updatedRole) => {
      queryClient.setQueryData<RoleSummary[]>(rolesQueryKeys.list(), (old) =>
        old?.map((role) => (role.id === roleId ? updatedRole : role)) ?? []
      );
      toast.success("Role updated");
      queryClient.invalidateQueries({ queryKey: rolesQueryKeys.list() });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Update failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useDeleteRole(roleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => rolesApi.remove(roleId),
    onSuccess: () => {
      queryClient.setQueryData<RoleSummary[]>(rolesQueryKeys.list(), (old) =>
        old?.filter((role) => role.id !== roleId) ?? []
      );
      toast.success("Role deleted");
      queryClient.invalidateQueries({ queryKey: rolesQueryKeys.list() });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Delete failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
