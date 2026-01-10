import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { blockchainWalletsService } from "@/services/blockchain-wallets.service";
import {
  ChainWalletStatus,
  SetupWalletsRequest,
  VerifyWalletsRequest,
} from "@/types/blockchain-wallets";
import { ActiveChain } from "@/types/burn-addresses";
import { toast } from "sonner";

export const blockchainWalletsQueryKeys = {
  all: ["blockchain-wallets"] as const,
  status: () => [...blockchainWalletsQueryKeys.all, "status"] as const,
  statusByChain: (chainId: string) =>
    [...blockchainWalletsQueryKeys.status(), chainId] as const,
  activeChains: () => [...blockchainWalletsQueryKeys.all, "active-chains"] as const,
};

/**
 * Get wallet status for all chains
 */
export function useAllChainsWalletStatus(
  initialData?: ChainWalletStatus[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: blockchainWalletsQueryKeys.status(),
    queryFn: () => blockchainWalletsService.getAllChainsWalletStatus(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

/**
 * Get wallet status for a specific chain
 */
export function useChainWalletStatus(chainId: string) {
  return useQuery({
    queryKey: blockchainWalletsQueryKeys.statusByChain(chainId),
    queryFn: () => blockchainWalletsService.getChainWalletStatus(chainId),
    enabled: !!chainId,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

/**
 * Get active chains
 */
export function useActiveChains(initialData?: ActiveChain[]) {
  return useQuery({
    queryKey: blockchainWalletsQueryKeys.activeChains(),
    queryFn: () => blockchainWalletsService.getActiveChains(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000, // 5 minutes (chains don't change often)
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
  });
}

/**
 * Setup mint and burn wallets for a chain
 */
export function useSetupWallets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: SetupWalletsRequest) =>
      blockchainWalletsService.setupWallets(request),
    onSuccess: (data) => {
      // Invalidate and refetch wallet status
      queryClient.invalidateQueries({
        queryKey: blockchainWalletsQueryKeys.status(),
      });
      queryClient.invalidateQueries({
        queryKey: blockchainWalletsQueryKeys.statusByChain(data.chainId),
      });
      toast.success("Wallets configured successfully", {
        description: data.message,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to configure wallets", {
        description:
          error?.response?.data?.message ||
          error?.message ||
          "An error occurred while configuring wallets",
      });
    },
  });
}

/**
 * Verify wallet configuration for a chain
 */
export function useVerifyWallets() {
  return useMutation({
    mutationFn: (request: VerifyWalletsRequest) =>
      blockchainWalletsService.verifyWallets(request),
    onSuccess: (data) => {
      toast.success("Wallet verification complete", {
        description: "Wallets are configured correctly",
      });
    },
    onError: (error: any) => {
      toast.error("Wallet verification failed", {
        description:
          error?.response?.data?.message ||
          error?.message ||
          "An error occurred while verifying wallets",
      });
    },
  });
}

