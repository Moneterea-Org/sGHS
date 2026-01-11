import { useQuery } from "@tanstack/react-query";
import { fiatAccountsService, FiatAccount } from "@/services/fiat-accounts.service";

// Centralized query keys
const fiatAccountsQueryKeys = {
  all: ["fiat-accounts"] as const,
  lists: () => [...fiatAccountsQueryKeys.all, "list"] as const,
};

// Get fiat accounts (static data - rarely changes)
export function useFiatAccounts(initialData?: FiatAccount[] | null) {
  return useQuery<FiatAccount[]>({
    queryKey: fiatAccountsQueryKeys.lists(),
    queryFn: () => fiatAccountsService.getFiatAccounts(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 15, // 15 minutes - static data
    gcTime: 1000 * 60 * 60, // 60 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

