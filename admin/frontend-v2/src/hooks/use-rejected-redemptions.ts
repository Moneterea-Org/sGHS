"use client";

import { useQuery } from "@tanstack/react-query";

import { redemptionsApi, type RejectedRedemptionsResponse } from "@/lib/api/redemptions";

export const rejectedRedemptionsQueryKeys = {
  all: ["rejected-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...rejectedRedemptionsQueryKeys.all, "list", params] as const,
};

export function useRejectedRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<RejectedRedemptionsResponse>({
    queryKey: rejectedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getRejectedRedemptions(params),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}
