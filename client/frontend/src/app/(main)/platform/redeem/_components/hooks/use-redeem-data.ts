"use client";

import { useQuery } from "@tanstack/react-query";
import { walletService, type Chain } from "@/services/wallet.service";
import { fiatAccountsService, type FiatAccount } from "@/services/fiat-accounts.service";
import type { Wallet } from "@/services/wallet.service";

// Fetch active chains
export function useChains() {
  return useQuery({
    queryKey: ["redeem", "chains"],
    queryFn: async () => {
      const response = await walletService.getActiveChains();
      return response.chains.filter((chain) => chain.isActive);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Fetch wallets for a specific chain
export function useWallets(chainId: string | null) {
  return useQuery({
    queryKey: ["redeem", "wallets", chainId],
    queryFn: async () => {
      if (!chainId) return [];
      const response = await walletService.getWallets();
      return response.wallets.filter(
        (w) =>
          w.preferredChainId === chainId &&
          w.isVerified &&
          w.isActive
      );
    },
    enabled: !!chainId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

// Fetch fiat accounts
export function useFiatAccounts() {
  return useQuery({
    queryKey: ["redeem", "fiat-accounts"],
    queryFn: async () => {
      const accounts = await fiatAccountsService.getFiatAccounts();
      return accounts.filter((acc) => acc.isActive);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Fetch fee structure (if you have an endpoint for this)
export function useFeeStructure() {
  return useQuery({
    queryKey: ["redeem", "fee-structure"],
    queryFn: async () => {
      // TODO: Replace with actual API call when available
      // For now, return default
      return {
        processingFeeRate: 0.01, // 1%
        minimumFee: 0,
        maximumFee: Infinity,
      };
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

