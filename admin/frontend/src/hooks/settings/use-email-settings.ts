import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { emailSettingsService } from "@/services/settings/email.service";
import { EmailSettings, UpdateEmailSettingsDto } from "@/types/settings/email";
import { toast } from "sonner";

export const emailSettingsQueryKeys = {
  all: ["email-settings"] as const,
  settings: () => [...emailSettingsQueryKeys.all, "settings"] as const,
};

export function useEmailSettings(
  initialData?: EmailSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: emailSettingsQueryKeys.settings(),
    queryFn: () => emailSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes - settings don't change often
    refetchInterval: false, // Don't auto-refetch settings
  });
}

export function useUpdateEmailSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateEmailSettingsDto) =>
      emailSettingsService.updateSettings(data),
    onSuccess: (data) => {
      queryClient.setQueryData(
        emailSettingsQueryKeys.settings(),
        data
      );
      toast.success("Email settings updated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });
}

