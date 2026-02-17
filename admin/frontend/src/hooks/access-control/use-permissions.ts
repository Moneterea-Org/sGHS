import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { accessControlService } from "@/services/access-control.service";
import { PermissionResponseDto } from "@/types/access-control";
import { ApiErrorResponse } from "@/types/staff";

import { accessControlQueryKeys } from "./query-keys";

// Get all permissions
// Static data: permissions rarely change, cache for 10 minutes, no auto-refetch
export function useAllPermissions(initialData?: PermissionResponseDto[]) {
  return useQuery({
    queryKey: accessControlQueryKeys.permissionsList(),
    queryFn: accessControlService.getAllPermissions,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 10 * 60 * 1000, // 10 minutes - static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus for static data
  });
}

// Get single permission by ID
export function usePermissionById(id: string) {
  return useQuery({
    queryKey: accessControlQueryKeys.permissionDetail(id),
    queryFn: () => accessControlService.getPermissionById(id),
    enabled: !!id,
  });
}

// Deactivate permission
export function useDeactivatePermission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => accessControlService.deactivatePermission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.permissionsList(),
      });
      toast.success("Permission deleted successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to delete permission";
      toast.error(message);
    },
  });
}

// Activate/Reactivate permission
export function useActivatePermission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => accessControlService.activatePermission(id),
    onSuccess: (updatedPermission) => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.permissionsList(),
      });
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.permissionDetail(updatedPermission.id),
      });
      queryClient.setQueryData(
        accessControlQueryKeys.permissionDetail(updatedPermission.id),
        updatedPermission
      );
      toast.success("Permission activated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to activate permission";
      toast.error(message);
    },
  });
}

// Reactivate is the same as activate
export function useReactivatePermission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => accessControlService.activatePermission(id),
    onSuccess: (updatedPermission) => {
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.permissionsList(),
      });
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.permissionDetail(updatedPermission.id),
      });
      queryClient.setQueryData(
        accessControlQueryKeys.permissionDetail(updatedPermission.id),
        updatedPermission
      );
      toast.success("Permission reactivated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to reactivate permission";
      toast.error(message);
    },
  });
}