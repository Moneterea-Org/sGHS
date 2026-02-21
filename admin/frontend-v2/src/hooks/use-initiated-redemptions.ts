"use client";

import { useQuery } from "@tanstack/react-query";

import { redemptionsApi, type InitiatedRedemptionsResponse } from "@/lib/api/redemptions";

export const initiatedRedemptionsQueryKeys = {
  all: ["initiated-redemptions"] as const,
  list: (params?: { limit?: number; offset?: number }) =>
    [...initiatedRedemptionsQueryKeys.all, "list", params] as const,
};

export function useInitiatedRedemptions(params?: { limit?: number; offset?: number }) {
  return useQuery<InitiatedRedemptionsResponse>({
    queryKey: initiatedRedemptionsQueryKeys.list(params),
    queryFn: () => redemptionsApi.getInitiatedRedemptions(params),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}
