import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { kycSettingsService } from "@/services/settings/kyc.service";
import { KycSettings, UpdateKycSettingsDto } from "@/types/settings/kyc";

const kycSettingsQueryKeys = {
  all: ["kycSettings"] as const,
  details: () => [...kycSettingsQueryKeys.all, "details"] as const,
};

export function useKycSettings(
  initialData?: KycSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: kycSettingsQueryKeys.details(),
    queryFn: () => kycSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 15 * 60 * 1000, // 15 minutes
  });
}

export function useUpdateKycSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateKycSettingsDto) =>
      kycSettingsService.updateSettings(data),
    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(kycSettingsQueryKeys.details(), updatedSettings);
      toast.success("KYC/AML settings updated successfully!");
    },
    onError: (error) => {
      toast.error("Failed to update KYC/AML settings.", {
        description: error.message || "Please try again.",
      });
    },
  });
}

