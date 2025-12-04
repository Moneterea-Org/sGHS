import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { applicationSettingsService } from "@/services/settings/application.service";
import { ApplicationSettings, UpdateApplicationSettingsDto } from "@/types/settings/application";
import { toast } from "sonner";

export const applicationSettingsQueryKeys = {
  all: ["application-settings"] as const,
  settings: () => [...applicationSettingsQueryKeys.all, "settings"] as const,
};

export function useApplicationSettings(
  initialData?: ApplicationSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: applicationSettingsQueryKeys.settings(),
    queryFn: () => applicationSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes - settings don't change often
    refetchInterval: false, // Don't auto-refetch settings
  });
}

export function useUpdateApplicationSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateApplicationSettingsDto) =>
      applicationSettingsService.updateSettings(data),
    onSuccess: (data) => {
      queryClient.setQueryData(
        applicationSettingsQueryKeys.settings(),
        data
      );
      toast.success("Application settings updated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });
}

