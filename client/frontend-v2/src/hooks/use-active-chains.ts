// hooks/use-active-chains.ts
import { useQuery } from "@tanstack/react-query";
import { walletsApi, type Chain } from "@/lib/api/wallets";

export const activeChainsQueryKeys = {
  all: ["activeChains"] as const,
  lists: () => [...activeChainsQueryKeys.all, "list"] as const,
};

export function useActiveChains(initialData?: Chain[]) {
  return useQuery({
    queryKey: activeChainsQueryKeys.lists(),
    queryFn: async () => {
      const response = await walletsApi.getActiveChains();
      return response.chains.filter((chain) => chain.isActive);
    },
    initialData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // 10 minutes
  });
}

