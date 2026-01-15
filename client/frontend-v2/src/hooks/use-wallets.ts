// hooks/use-wallets.ts
import { useQuery } from "@tanstack/react-query";
import { walletsApi, type Wallet } from "@/lib/api/wallets";

export const walletsQueryKeys = {
  all: ["wallets"] as const,
  lists: () => [...walletsQueryKeys.all, "list"] as const,
  details: () => [...walletsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...walletsQueryKeys.details(), id] as const,
};

export function useWallets(
  initialData?: Wallet[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: walletsQueryKeys.lists(),
    queryFn: () => walletsApi.getAll(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 0, // Always consider data stale to allow cache updates
    refetchInterval: 60 * 1000, // 1 minute
    refetchOnMount: true,
  });
}

export function useWallet(id: string, initialData?: Wallet) {
  return useQuery({
    queryKey: walletsQueryKeys.detail(id),
    queryFn: () => walletsApi.getById(id),
    initialData,
    enabled: !!id,
    staleTime: 30 * 1000,
  });
}

