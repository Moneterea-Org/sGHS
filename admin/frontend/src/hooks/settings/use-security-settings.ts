import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { securitySettingsService } from "@/services/settings/security.service";
import { SecuritySettings, UpdateSecuritySettingsDto } from "@/types/settings/security";
import { toast } from "sonner";

export const securitySettingsQueryKeys = {
  all: ["security-settings"] as const,
  settings: () => [...securitySettingsQueryKeys.all, "settings"] as const,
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

export function useUpdateSecuritySettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateSecuritySettingsDto) =>
      securitySettingsService.updateSettings(data),
    onSuccess: (data) => {
      queryClient.setQueryData(
        securitySettingsQueryKeys.settings(),
        data
      );
      toast.success("Security settings updated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });
}

