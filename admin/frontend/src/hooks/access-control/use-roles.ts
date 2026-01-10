import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { accessControlService } from "@/services/access-control.service";
import {
  CreateRoleDto,
  UpdateRoleDto,
  UpdateRolePermissionsDto,
  RoleResponseDto,
} from "@/types/access-control";
import { ApiErrorResponse } from "@/types/staff";

import { accessControlQueryKeys } from "./query-keys";

// Get all roles
// Static data: roles rarely change, cache for 10 minutes, no auto-refetch
export function useAllRoles(initialData?: RoleResponseDto[]) {
  return useQuery({
    queryKey: accessControlQueryKeys.rolesList(),
    queryFn: accessControlService.getAllRoles,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 10 * 60 * 1000, // 10 minutes - static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus for static data
  });
}

// Get single role by ID
// Static data: roles rarely change, cache for 10 minutes, no auto-refetch
export function useRoleById(id: string, initialData?: RoleResponseDto) {
  return useQuery({
    queryKey: accessControlQueryKeys.roleDetail(id),
    queryFn: () => accessControlService.getRoleById(id),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    enabled: !!id,
    staleTime: 10 * 60 * 1000, // 10 minutes - static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus for static data
  });
}

// Get staff by role
export function useStaffByRole(roleId: string) {
  return useQuery({
    queryKey: [...accessControlQueryKeys.roleDetail(roleId), "staff"] as const,
    queryFn: () => accessControlService.getStaffByRole(roleId),
    enabled: !!roleId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

// Create role
export function useCreateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRoleDto) => accessControlService.createRole(data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.rolesList(),
      });
      toast.success("Role created successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to create role";
      toast.error(message);
    },
  });
}

// Update role
export function useUpdateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRoleDto }) =>
      accessControlService.updateRole(id, data),
    onSuccess: (updatedRole) => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.rolesList(),
      });
      if (updatedRole.id) {
        queryClient.invalidateQueries({
          queryKey: accessControlQueryKeys.roleDetail(updatedRole.id),
        });
        queryClient.setQueryData(
          accessControlQueryKeys.roleDetail(updatedRole.id),
          updatedRole
        );
      }
      toast.success("Role updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to update role";
      toast.error(message);
    },
  });
}

// Delete role
export function useDeleteRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => accessControlService.deleteRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.rolesList(),
      });
      toast.success("Role deleted successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to delete role";
      toast.error(message);
    },
  });
}

// Update role permissions
export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      data,
    }: {
      roleId: string;
      data: UpdateRolePermissionsDto;
    }) => accessControlService.updateRolePermissions(roleId, data),
    onSuccess: (updatedRole) => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.rolesList(),
      });
      if (updatedRole.id) {
        queryClient.invalidateQueries({
          queryKey: accessControlQueryKeys.roleDetail(updatedRole.id),
        });
        queryClient.setQueryData(
          accessControlQueryKeys.roleDetail(updatedRole.id),
          updatedRole
        );
      }
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.permissionsList(),
      });
      toast.success("Role permissions updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to update role permissions";
      toast.error(message);
    },
  });
}
