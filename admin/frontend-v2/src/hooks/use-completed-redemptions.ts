"use client";

import { useQuery } from "@tanstack/react-query";

import { redemptionsApi, type CompletedRedemptionsResponse } from "@/lib/api/redemptions";

export const completedRedemptionsQueryKeys = {
  all: ["completed-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...completedRedemptionsQueryKeys.all, "list", params] as const,
};

export function useCompletedRedemptions(
  params?: { limit?: number; offset?: number },
  initialData?: CompletedRedemptionsResponse | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: completedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getCompletedRedemptions(params),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

