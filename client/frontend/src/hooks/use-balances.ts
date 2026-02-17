import { useQuery } from "@tanstack/react-query";
import { balancesService, UserBalances } from "@/services/balances.service";

// Centralized query keys
const balancesQueryKeys = {
  all: ["balances"] as const,
  user: () => [...balancesQueryKeys.all, "user"] as const,
};

// Get user balances (semi-static data)
export function useBalances(initialData?: UserBalances) {
  return useQuery<UserBalances>({
    queryKey: balancesQueryKeys.user(),
    queryFn: () => balancesService.getBalances(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes - semi-static data
    gcTime: 1000 * 60 * 30, // 30 minutes - keep in cache
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

