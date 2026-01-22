// hooks/use-fiat-accounts.ts
import { useQuery } from "@tanstack/react-query";
import { fiatAccountsApi, type FiatAccount, type FiatAccountType } from "@/lib/api/fiat-accounts";

export const fiatAccountsQueryKeys = {
  all: ["fiatAccounts"] as const,
  lists: () => [...fiatAccountsQueryKeys.all, "list"] as const,
  // When type is undefined, use lists() key directly (for "all accounts")
  // When type is provided, include it in the key
  list: (type?: FiatAccountType) => 
    type ? [...fiatAccountsQueryKeys.lists(), type] : fiatAccountsQueryKeys.lists(),
  details: () => [...fiatAccountsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...fiatAccountsQueryKeys.details(), id] as const,
  default: (type: FiatAccountType) => [...fiatAccountsQueryKeys.all, "default", type] as const,
};

export function useFiatAccounts(
  type?: FiatAccountType,
  initialData?: FiatAccount[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: fiatAccountsQueryKeys.list(type),
    queryFn: () => fiatAccountsApi.getAll(type),
    initialData,
    initialDataUpdatedAt,
    staleTime: 0, // Always consider data stale to allow cache updates
    refetchInterval: 60 * 1000, // 1 minute
    // Refetch on mount to ensure we get latest data after mutations
    refetchOnMount: true,
  });
}

export function useFiatAccount(id: string, initialData?: FiatAccount) {
  return useQuery({
    queryKey: fiatAccountsQueryKeys.detail(id),
    queryFn: () => fiatAccountsApi.getById(id),
    initialData,
    enabled: !!id,
    staleTime: 30 * 1000,
  });
}

export function useDefaultFiatAccount(
  type: FiatAccountType,
  initialData?: FiatAccount | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: fiatAccountsQueryKeys.default(type),
    queryFn: () => fiatAccountsApi.getDefault(type),
    initialData: initialData ?? undefined,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchOnMount: true,
  });
}
