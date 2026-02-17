import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { burnAddressesService } from "@/services/burn-addresses.service";
import {
  BurnAddressesResponse,
  AddBurnWalletRequest,
  AddBurnWalletResponse,
  DeactivateBurnWalletResponse,
  BurnWalletBalance,
  ApiErrorResponse,
  ActiveChain,
} from "@/types/burn-addresses";

// Centralized query keys
const burnAddressesQueryKeys = {
  all: ["burn-addresses"] as const,
  burnAddresses: () => [...burnAddressesQueryKeys.all, "addresses"] as const,
  balance: (walletId: string) => [...burnAddressesQueryKeys.all, "balance", walletId] as const,
  activeChains: () => [...burnAddressesQueryKeys.all, "active-chains"] as const,
};

// Get all burn addresses (public addresses for users)
export function useBurnAddresses(initialData?: BurnAddressesResponse) {
  return useQuery<BurnAddressesResponse>({
    queryKey: burnAddressesQueryKeys.burnAddresses(),
    queryFn: () => burnAddressesService.getBurnAddresses(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Get burn wallet balance
export function useBurnWalletBalance(walletId: string, enabled: boolean = true) {
  return useQuery<BurnWalletBalance>({
    queryKey: burnAddressesQueryKeys.balance(walletId),
    queryFn: () => burnAddressesService.getBurnWalletBalance(walletId),
    enabled: enabled && !!walletId,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Add burn wallet mutation
export function useAddBurnWallet() {
  const queryClient = useQueryClient();

  return useMutation<AddBurnWalletResponse, AxiosError<ApiErrorResponse>, AddBurnWalletRequest>({
    mutationFn: (request: AddBurnWalletRequest) => burnAddressesService.addBurnWallet(request),
    onSuccess: () => {
      // Invalidate burn addresses to refetch the list
      queryClient.invalidateQueries({ queryKey: burnAddressesQueryKeys.burnAddresses() });
      toast.success("Burn wallet added successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to add burn wallet";
      toast.error(message);
    },
  });
}

// Toggle burn wallet status mutation (activate/deactivate)
export function useToggleBurnWalletStatus(action: "activate" | "deactivate") {
  const queryClient = useQueryClient();

  return useMutation<DeactivateBurnWalletResponse, AxiosError<ApiErrorResponse>, string>({
    mutationFn: (walletId: string) => burnAddressesService.deactivateBurnWallet(walletId, action),
    onSuccess: (_, walletId) => {
      // Invalidate burn addresses to refetch the list
      queryClient.invalidateQueries({ queryKey: burnAddressesQueryKeys.burnAddresses() });
      queryClient.invalidateQueries({ queryKey: burnAddressesQueryKeys.balance(walletId) });
      toast.success(`Burn wallet ${action}d successfully`);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? `Failed to ${action} burn wallet`;
      toast.error(message);
    },
  });
}

// Deactivate burn wallet mutation (for backward compatibility)
export function useDeactivateBurnWallet() {
  return useToggleBurnWalletStatus("deactivate");
}

// Activate burn wallet mutation
export function useActivateBurnWallet() {
  return useToggleBurnWalletStatus("activate");
}

// Get active chains
export function useActiveChains(initialData?: ActiveChain[]) {
  return useQuery<ActiveChain[]>({
    queryKey: burnAddressesQueryKeys.activeChains(),
    queryFn: () => burnAddressesService.getActiveChains(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000, // 5 minutes (chains don't change often)
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
  });
}

