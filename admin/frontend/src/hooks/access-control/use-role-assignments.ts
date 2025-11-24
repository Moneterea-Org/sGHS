import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { accessControlService } from "@/services/access-control.service";
import {
  AssignRoleToStaffDto,
  BulkAssignRoleDto,
} from "@/types/access-control";
import { ApiErrorResponse } from "@/types/staff";

import { accessControlQueryKeys } from "./query-keys";

// Assign role to single staff member
export function useAssignRoleToStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      staffId,
      data,
    }: {
      staffId: string;
      data: AssignRoleToStaffDto;
    }) => accessControlService.assignRoleToStaff(staffId, data),
    onSuccess: (_, variables) => {
      // Invalidate staff queries
      queryClient.invalidateQueries({
        queryKey: ["staff", "list"],
      });
      queryClient.invalidateQueries({
        queryKey: ["staff", "detail", variables.staffId],
      });
      // Invalidate roles list to update staff count
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.rolesList(),
      });
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.roleDetail(variables.data.roleId),
      });
      // Invalidate staff-by-role query
      queryClient.invalidateQueries({
        queryKey: [
          ...accessControlQueryKeys.roleDetail(variables.data.roleId),
          "staff",
        ],
      });
      toast.success("Role assigned to staff successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to assign role to staff";
      toast.error(message);
    },
  });
}

// Bulk assign role to multiple staff members
export function useBulkAssignRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BulkAssignRoleDto) =>
      accessControlService.bulkAssignRole(data),
    onSuccess: (result, variables) => {
      // Invalidate staff queries
      queryClient.invalidateQueries({
        queryKey: ["staff", "list"],
      });

      // Invalidate specific staff details for successfully assigned staff
      result.results.successfulIds.forEach((staffId) => {
        queryClient.invalidateQueries({
          queryKey: ["staff", "detail", staffId],
        });
      });

      // Invalidate role queries
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.rolesList(),
      });
      queryClient.invalidateQueries({
        queryKey: accessControlQueryKeys.roleDetail(variables.roleId),
      });

      // Invalidate staff-by-role query
      queryClient.invalidateQueries({
        queryKey: [
          ...accessControlQueryKeys.roleDetail(variables.roleId),
          "staff",
        ],
      });

      // Show appropriate toast based on results
      if (result.results.failed === 0) {
        toast.success(
          `Successfully assigned role to ${result.results.successful} staff member${result.results.successful > 1 ? "s" : ""}`
        );
      } else {
        toast.warning(
          `Assigned to ${result.results.successful} staff. ${result.results.failed} failed.`
        );
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data.message ?? "Failed to bulk assign role";
      toast.error(message);
    },
  });
}