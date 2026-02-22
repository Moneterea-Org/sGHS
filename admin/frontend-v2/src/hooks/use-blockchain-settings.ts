"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { blockchainSettingsApi, type BlockchainSettingsResponse, type UpdateBlockchainSettingsRequest } from "@/lib/api/blockchain-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";

export const blockchainSettingsQueryKeys = {
  all: ["blockchain-settings"] as const,
  settings: () => [...blockchainSettingsQueryKeys.all, "settings"] as const,
};

export function useBlockchainSettings(initialData?: BlockchainSettingsResponse) {
  return useQuery<BlockchainSettingsResponse>({
    queryKey: blockchainSettingsQueryKeys.settings(),
    queryFn: () => blockchainSettingsApi.get(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useUpdateBlockchainSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateBlockchainSettingsRequest) => blockchainSettingsApi.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: blockchainSettingsQueryKeys.settings() });
      toast.success("Blockchain settings updated successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to update blockchain settings", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

