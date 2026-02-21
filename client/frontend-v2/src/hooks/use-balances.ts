// hooks/use-balances.ts
import { useQuery } from "@tanstack/react-query";
import { balancesApi, type BalancesResponse } from "@/lib/api/balances";

export const balancesQueryKeys = {
  all: ["balances"] as const,
  current: () => [...balancesQueryKeys.all, "current"] as const,
};

export function useBalances(
  initialData?: BalancesResponse | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: balancesQueryKeys.current(),
    queryFn: () => balancesApi.getBalances(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

