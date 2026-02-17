import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { staffService } from "@/services/staff.service";
import {
  ApiErrorResponse,
  UpdateStaffDto,
  StaffFilters,
  StaffListItem,
  Staff,
} from "@/types/staff";

// Centralized query keys
const staffQueryKeys = {
  all: ["staff"] as const,
  lists: () => [...staffQueryKeys.all, "list"] as const,
  list: (filters?: StaffFilters) =>
    [...staffQueryKeys.lists(), filters] as const,
  details: () => [...staffQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...staffQueryKeys.details(), id] as const,
};

// Get all staff
// Semi-static data: staff list changes moderately, cache for 5 minutes
export function useAllStaff(initialData?: StaffListItem[]) {
  return useQuery({
    queryKey: staffQueryKeys.list(),
    queryFn: staffService.getAll,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000, // 5 minutes - semi-static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus
    // Optional: refetch every 2 minutes in background if needed
    // refetchInterval: 2 * 60 * 1000,
  });
}

// Get single staff details
// Semi-static data: staff details change moderately, cache for 5 minutes
export function useStaffById(id: string, initialData?: Staff) {
  return useQuery({
    queryKey: staffQueryKeys.detail(id),
    queryFn: () => staffService.getById(id),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes - semi-static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus
  });
}

// Update staff (current user from JWT)
export function useUpdateStaffProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateStaffDto) => staffService.update(data),
    onSuccess: (updatedStaff) => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: staffQueryKeys.detail(updatedStaff.id),
      });
      queryClient.setQueryData(
        staffQueryKeys.detail(updatedStaff.id),
        updatedStaff
      );

      toast.success("Staff member updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to update staff";
      toast.error(message);
    },
  });
}

// Update staff (admin action)
export function useAdminUpdateStaffProfile(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateStaffDto) =>
      staffService.updateByAdmin(staffId, data),
    onSuccess: (updatedStaff) => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: staffQueryKeys.detail(updatedStaff.id),
      });
      queryClient.setQueryData(
        staffQueryKeys.detail(updatedStaff.id),
        updatedStaff
      );

      toast.success("Staff member updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to update staff";
      toast.error(message);
    },
  });
}

// Update staff profile image
export function useUpdateStaffProfileImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => staffService.updateProfileImage(file),
    onSuccess: (updatedStaff) => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: staffQueryKeys.detail(updatedStaff.id),
      });
      queryClient.setQueryData(
        staffQueryKeys.detail(updatedStaff.id),
        updatedStaff
      );

      toast.success("Profile image updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to update profile image";
      toast.error(message);
    },
  });
}

// Change staff password
export function useChangeStaffPassword() {
  return useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      staffService.changePassword(data),
    onSuccess: () => {
      toast.success("Password changed successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      console.error("Change password error:", error);
      const message =
        error.response?.data.message ?? "Failed to change password";
      toast.error(message);
    },
  });
}
// Reset staff password (admin action)
export function useResetStaffPassword(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { newPassword: string }) =>
      staffService.resetPassword(staffId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: staffQueryKeys.detail(staffId),
      });
      toast.success("Password reset successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      console.error("Reset password error:", error);
      const message =
        error.response?.data.message ?? "Failed to reset password";
      toast.error(message);
    },
  });
}

// Deactivate staff member (admin action)
export function useDeactivateStaffMember(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => staffService.deactivateStaffMember(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: staffQueryKeys.detail(staffId),
      });
      toast.success("Staff member deactivated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to deactivate staff member";
      toast.error(message);
    },
  });
}

// Activate staff member (admin action)
export function useActivateStaffMember(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => staffService.activateStaffMember(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: staffQueryKeys.detail(staffId),
      });
      toast.success("Staff member activated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to activate staff member";
      toast.error(message);
    },
  });
}
