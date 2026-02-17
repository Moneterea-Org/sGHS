import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sessionSettingsService } from "@/services/settings/session.service";
import {
  SessionSettings,
  UpdateSessionSettingsDto,
} from "@/types/settings/session";

const sessionSettingsQueryKeys = {
  all: ["sessionSettings"] as const,
  details: () => [...sessionSettingsQueryKeys.all, "details"] as const,
};

export function useSessionSettings(
  initialData?: SessionSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: sessionSettingsQueryKeys.details(),
    queryFn: () => sessionSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 15 * 60 * 1000, // 15 minutes
  });
}

export function useUpdateSessionSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateSessionSettingsDto) =>
      sessionSettingsService.updateSettings(data),
    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(
        sessionSettingsQueryKeys.details(),
        updatedSettings
      );
      toast.success("Session & Access Control settings updated successfully!");
    },
    onError: (error) => {
      toast.error("Failed to update Session & Access Control settings.", {
        description: error.message || "Please try again.",
      });
    },
  });
}

