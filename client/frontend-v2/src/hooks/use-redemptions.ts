// hooks/use-redemptions.ts
import { useQuery } from "@tanstack/react-query";
import { redeemsApi, type Redemption, type RedemptionStatus } from "@/lib/api/redeems";

export const redemptionsQueryKeys = {
  all: ["redemptions"] as const,
  lists: () => [...redemptionsQueryKeys.all, "list"] as const,
  list: (status?: RedemptionStatus) =>
    status ? [...redemptionsQueryKeys.lists(), status] : redemptionsQueryKeys.lists(),
};

export function useRedemptions(
  status?: RedemptionStatus,
  initialData?: Redemption[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: redemptionsQueryKeys.list(status),
    queryFn: () => redeemsApi.getAll({ status }),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

