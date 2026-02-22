"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authPolicyApi, type SecurityPolicyType, type UpdateSecurityPolicyRequest } from "@/lib/api/auth-policy";
import { authPolicyQueryKeys } from "./use-auth-policy";
import { ErrorHandler } from "@/lib/errors/handler";

export function useUpdateAuthPolicy(type: SecurityPolicyType) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateSecurityPolicyRequest) => authPolicyApi.update(type, data),
    onSuccess: (updatedPolicy) => {
      // Update the cache with the new policy data
      queryClient.setQueryData(authPolicyQueryKeys.detail(type), updatedPolicy);
      
      // Also invalidate the list query to ensure consistency
      queryClient.invalidateQueries({ queryKey: authPolicyQueryKeys.lists(), refetchType: "all" });
      
      toast.success("Security policy updated successfully", {
        description: "The security policy settings have been saved.",
      });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to update security policy", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

