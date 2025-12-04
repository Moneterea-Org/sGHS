import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { blockchainSettingsService } from "@/services/settings/blockchain.service";
import {
  BlockchainSettings,
  UpdateBlockchainSettingsDto,
} from "@/types/settings/blockchain";

const blockchainSettingsQueryKeys = {
  all: ["blockchainSettings"] as const,
  details: () => [...blockchainSettingsQueryKeys.all, "details"] as const,
};

export function useBlockchainSettings(
  initialData?: BlockchainSettings,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: blockchainSettingsQueryKeys.details(),
    queryFn: () => blockchainSettingsService.getSettings(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 15 * 60 * 1000, // 15 minutes
  });
}

export function useUpdateBlockchainSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateBlockchainSettingsDto) =>
      blockchainSettingsService.updateSettings(data),
    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(
        blockchainSettingsQueryKeys.details(),
        updatedSettings
      );
      toast.success("Blockchain settings updated successfully!");
    },
    onError: (error) => {
      toast.error("Failed to update blockchain settings.", {
        description: error.message || "Please try again.",
      });
    },
  });
}

