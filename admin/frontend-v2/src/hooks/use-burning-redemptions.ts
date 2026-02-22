"use client";

import { useQuery } from "@tanstack/react-query";

import { redemptionsApi, type BurningRedemptionsResponse } from "@/lib/api/redemptions";

export const burningRedemptionsQueryKeys = {
  all: ["burning-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...burningRedemptionsQueryKeys.all, "list", params] as const,
};

export function useBurningRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<BurningRedemptionsResponse>({
    queryKey: burningRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getBurningRedemptions(params),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000, // Refresh more frequently for burning status
  });
}
