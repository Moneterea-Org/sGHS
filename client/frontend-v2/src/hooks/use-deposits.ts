// hooks/use-deposits.ts
import { useQuery } from "@tanstack/react-query";
import { depositsApi, type Deposit, type DepositStatus } from "@/lib/api/deposits";

export const depositsQueryKeys = {
  all: ["deposits"] as const,
  lists: () => [...depositsQueryKeys.all, "list"] as const,
  list: (status?: DepositStatus) =>
    status ? [...depositsQueryKeys.lists(), status] : depositsQueryKeys.lists(),
};

export function useDeposits(
  status?: DepositStatus,
  initialData?: Deposit[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: depositsQueryKeys.list(status),
    queryFn: () => depositsApi.getAll({ status }),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

