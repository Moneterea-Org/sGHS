import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { systemSettingsService } from "@/services/settings/system.service";
import {
  SystemSettings,
  UpdateSystemSettingsDto,
} from "@/types/settings/system";

const systemSettingsQueryKeys = {
  all: ["systemSettings"] as const,
  details: () => [...systemSettingsQueryKeys.all, "details"] as const,
};

export function useSystemSettings(
  initialData?: SystemSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: systemSettingsQueryKeys.details(),
    queryFn: () => systemSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 15 * 60 * 1000, // 15 minutes
  });
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateSystemSettingsDto) =>
      systemSettingsService.updateSettings(data),
    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(
        systemSettingsQueryKeys.details(),
        updatedSettings
      );
      toast.success("System & Maintenance settings updated successfully!");
    },
    onError: (error) => {
      toast.error("Failed to update System & Maintenance settings.", {
        description: error.message || "Please try again.",
      });
    },
  });
}

