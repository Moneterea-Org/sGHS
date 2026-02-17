import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { rateLimitingSettingsService } from "@/services/settings/rate-limiting.service";
import {
  RateLimitingSettings,
  UpdateRateLimitingSettingsDto,
} from "@/types/settings/rate-limiting";

const rateLimitingSettingsQueryKeys = {
  all: ["rateLimitingSettings"] as const,
  details: () => [...rateLimitingSettingsQueryKeys.all, "details"] as const,
};

export function useRateLimitingSettings(
  initialData?: RateLimitingSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: rateLimitingSettingsQueryKeys.details(),
    queryFn: () => rateLimitingSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 15 * 60 * 1000, // 15 minutes
  });
}

export function useUpdateRateLimitingSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateRateLimitingSettingsDto) =>
      rateLimitingSettingsService.updateSettings(data),
    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(
        rateLimitingSettingsQueryKeys.details(),
        updatedSettings
      );
      toast.success("Rate Limiting & Validation settings updated successfully!");
    },
    onError: (error) => {
      toast.error("Failed to update Rate Limiting & Validation settings.", {
        description: error.message || "Please try again.",
      });
    },
  });
}

