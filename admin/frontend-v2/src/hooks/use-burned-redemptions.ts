"use client";

import { useQuery } from "@tanstack/react-query";

import { redemptionsApi, type BurnedRedemptionsResponse } from "@/lib/api/redemptions";

export const burnedRedemptionsQueryKeys = {
  all: ["burned-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...burnedRedemptionsQueryKeys.all, "list", params] as const,
};

export function useBurnedRedemptions(
  params?: { limit?: number; offset?: number },
  initialData?: BurnedRedemptionsResponse | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: burnedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getBurnedRedemptions(params),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

