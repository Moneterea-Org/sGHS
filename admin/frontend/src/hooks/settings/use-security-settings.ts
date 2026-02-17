import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { securitySettingsService } from "@/services/settings/security.service";
import { SecuritySettings, UpdateSecuritySettingsDto, UpdateSecurityPolicyDto } from "@/types/settings/security";
import { toast } from "sonner";

export const securitySettingsQueryKeys = {
  all: ["security-settings"] as const,
  settings: () => [...securitySettingsQueryKeys.all, "settings"] as const,
  policy: (type: "super_admin" | "normal_staff") => [...securitySettingsQueryKeys.all, "policy", type] as const,
};

export function useSecuritySettings(
  initialData?: SecuritySettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: securitySettingsQueryKeys.settings(),
    queryFn: () => securitySettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes - settings don't change often
    refetchInterval: false, // Don't auto-refetch settings
  });
}

export function useUpdateSecurityPolicy(type: "super_admin" | "normal_staff") {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateSecurityPolicyDto) =>
      securitySettingsService.updatePolicy(type, data),
    onSuccess: () => {
      // Invalidate both the specific policy and the settings query
      queryClient.invalidateQueries({ queryKey: securitySettingsQueryKeys.policy(type) });
      queryClient.invalidateQueries({ queryKey: securitySettingsQueryKeys.settings() });
      toast.success(`${type === "super_admin" ? "Super Admin" : "Normal Staff"} security policy updated successfully`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to update security policy: ${error.message}`);
    },
  });
}

export function useUpdateSecuritySettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateSecuritySettingsDto) => {
      // Update both policies if provided
      const updates: Promise<any>[] = [];
      
      if (data.superAdmin) {
        updates.push(securitySettingsService.updatePolicy("super_admin", data.superAdmin));
      }
      
      if (data.normalStaff) {
        updates.push(securitySettingsService.updatePolicy("normal_staff", data.normalStaff));
      }

      await Promise.all(updates);
      
      // Return updated settings
      return securitySettingsService.getSettings();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(securitySettingsQueryKeys.settings(), data);
      toast.success("Security settings updated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });
}

export function useResetSecurityPolicies() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => securitySettingsService.resetPolicies(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: securitySettingsQueryKeys.all });
      toast.success("Security policies reset to defaults");
    },
    onError: (error: Error) => {
      toast.error(`Failed to reset policies: ${error.message}`);
    },
  });
}
