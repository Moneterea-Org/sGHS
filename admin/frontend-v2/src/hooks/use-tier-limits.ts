"use client";

import { useQuery } from "@tanstack/react-query";
import { tierLimitsApi, type TierLimit, type KycTier } from "@/lib/api/tier-limits";

export const tierLimitsQueryKeys = {
  all: ["tier-limits"] as const,
  lists: () => [...tierLimitsQueryKeys.all, "list"] as const,
  list: () => [...tierLimitsQueryKeys.lists()] as const,
  details: () => [...tierLimitsQueryKeys.all, "detail"] as const,
  detail: (tier: KycTier) => [...tierLimitsQueryKeys.details(), tier] as const,
};

export function useTierLimits() {
  return useQuery<TierLimit[]>({
    queryKey: tierLimitsQueryKeys.list(),
    queryFn: () => tierLimitsApi.getAll(),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 60 seconds
  });
}

export function useTierLimit(tier: KycTier) {
  return useQuery<TierLimit>({
    queryKey: tierLimitsQueryKeys.detail(tier),
    queryFn: () => tierLimitsApi.getByTier(tier),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 60 seconds
  });
}

