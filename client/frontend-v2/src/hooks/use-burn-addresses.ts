// hooks/use-burn-addresses.ts
import { useQuery } from "@tanstack/react-query";
import { blockchainConfigApi, type BurnAddress } from "@/lib/api/blockchain-config";

export const burnAddressesQueryKeys = {
  all: ["burnAddresses"] as const,
  lists: () => [...burnAddressesQueryKeys.all, "list"] as const,
};

export function useBurnAddresses(
  initialData?: BurnAddress[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: burnAddressesQueryKeys.lists(),
    queryFn: async () => {
      const addresses = await blockchainConfigApi.getBurnAddresses();
      return addresses.filter((addr) => addr.isActive);
    },
    initialData,
    initialDataUpdatedAt,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // 10 minutes
  });
}

