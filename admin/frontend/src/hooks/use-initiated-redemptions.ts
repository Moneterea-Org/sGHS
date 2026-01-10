import { useQuery } from "@tanstack/react-query";
import { initiatedRedemptionsService } from "@/services/initiated-redemptions.service";
import { PendingRedemption } from "@/types/pending-redemptions";

// Centralized query keys
export const initiatedRedemptionsQueryKeys = {
  all: ["initiated-redemptions"] as const,
  lists: () => [...initiatedRedemptionsQueryKeys.all, "list"] as const,
  list: (limit?: number, offset?: number) => [...initiatedRedemptionsQueryKeys.lists(), limit, offset] as const,
  details: () => [...initiatedRedemptionsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...initiatedRedemptionsQueryKeys.details(), id] as const,
};

// Get all initiated redemptions
export function useInitiatedRedemptions(
  limit?: number,
  offset?: number,
  initialData?: PendingRedemption[]
) {
  return useQuery<PendingRedemption[]>({
    queryKey: initiatedRedemptionsQueryKeys.list(limit, offset),
    queryFn: () => initiatedRedemptionsService.getAllInitiated(limit, offset),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

