import { useQuery } from "@tanstack/react-query";
import { balancesService, UserBalances } from "@/services/balances.service";

// Centralized query keys
const balancesQueryKeys = {
  all: ["balances"] as const,
  user: () => [...balancesQueryKeys.all, "user"] as const,
};

// Get user balances
export function useBalances(initialData?: UserBalances) {
  return useQuery<UserBalances>({
    queryKey: balancesQueryKeys.user(),
    queryFn: () => balancesService.getBalances(),
    initialData: initialData ?? undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

