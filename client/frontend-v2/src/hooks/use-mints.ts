// hooks/use-mints.ts
import { useQuery } from "@tanstack/react-query";
import { mintsApi, type Mint, type MintStatus } from "@/lib/api/mints";

export const mintsQueryKeys = {
  all: ["mints"] as const,
  lists: () => [...mintsQueryKeys.all, "list"] as const,
  list: (params?: { limit?: number; offset?: number; status?: MintStatus }) =>
    params ? [...mintsQueryKeys.lists(), params] : mintsQueryKeys.lists(),
};

export function useMints(
  params?: { limit?: number; offset?: number; status?: MintStatus },
  initialData?: Mint[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: mintsQueryKeys.list(params),
    queryFn: () => mintsApi.getAll(params),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

