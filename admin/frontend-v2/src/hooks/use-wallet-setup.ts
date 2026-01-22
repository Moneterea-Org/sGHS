"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { walletSetupApi, type ChainWalletStatus, type SetupWalletsRequest, type VerifyWalletsRequest } from "@/lib/api/wallet-setup";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";

export const walletSetupQueryKeys = {
  all: ["wallet-setup"] as const,
  allStatus: () => [...walletSetupQueryKeys.all, "status"] as const,
  allChainsStatus: () => [...walletSetupQueryKeys.allStatus(), "all-chains"] as const,
  chainStatus: (chainId: string) => [...walletSetupQueryKeys.allStatus(), chainId] as const,
};

export function useAllChainsWalletStatus(initialData?: ChainWalletStatus[]) {
  return useQuery<ChainWalletStatus[]>({
    queryKey: walletSetupQueryKeys.allChainsStatus(),
    queryFn: () => walletSetupApi.getAllChainsWalletStatus(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useChainWalletStatus(chainId: string, enabled: boolean = true) {
  return useQuery<ChainWalletStatus>({
    queryKey: walletSetupQueryKeys.chainStatus(chainId),
    queryFn: () => walletSetupApi.getChainWalletStatus(chainId),
    enabled: enabled && !!chainId,
    staleTime: 30 * 1000,
  });
}

export function useSetupWallets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SetupWalletsRequest) => walletSetupApi.setupWallets(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: walletSetupQueryKeys.allStatus() });
      toast.success("Burn wallet configured successfully", {
        description: data.message,
      });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to setup burn wallet", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useVerifyWallets() {
  return useMutation({
    mutationFn: (data: VerifyWalletsRequest) => walletSetupApi.verifyWallets(data),
    onSuccess: (data) => {
      toast.success("Burn wallet verified successfully", {
        description: data.message,
      });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to verify burn wallet", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

