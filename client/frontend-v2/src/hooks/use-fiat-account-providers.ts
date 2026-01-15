// hooks/use-fiat-account-providers.ts
import { useQuery } from "@tanstack/react-query";
import { fiatAccountsApi } from "@/lib/api/fiat-accounts";

export interface Bank {
  name: string;
  value: string; // Banks API returns 'value' not 'code'
}

export interface MoMoProvider {
  name: string;
  code: string; // MoMo API returns 'code'
}

export function useSupportedBanks() {
  return useQuery({
    queryKey: ["fiatAccounts", "banks"],
    queryFn: () => fiatAccountsApi.getSupportedBanks(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useSupportedMoMoProviders() {
  return useQuery({
    queryKey: ["fiatAccounts", "momoProviders"],
    queryFn: () => fiatAccountsApi.getSupportedMoMoProviders(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

