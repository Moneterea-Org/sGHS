// hooks/use-limits.ts
import { useQuery } from "@tanstack/react-query";
import { limitsApi, type UserLimits, type PerChainRedemptionLimit } from "@/lib/api/limits";

export const limitsQueryKeys = {
  all: ["limits"] as const,
  current: () => [...limitsQueryKeys.all, "current"] as const,
  perChainRedemption: () => [...limitsQueryKeys.all, "per-chain-redemption"] as const,
};

export function useLimits() {
  return useQuery({
    queryKey: limitsQueryKeys.current(),
    queryFn: () => limitsApi.getUserLimits(),
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  });
}

export function usePerChainRedemptionLimits() {
  return useQuery({
    queryKey: limitsQueryKeys.perChainRedemption(),
    queryFn: () => limitsApi.getPerChainRedemptionLimits(),
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  });
}
