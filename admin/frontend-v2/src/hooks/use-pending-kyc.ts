"use client";

import { useQuery } from "@tanstack/react-query";

import { kycApi, type PendingKycRecord } from "@/lib/api/kyc";

export const pendingKycQueryKeys = {
  all: ["pending-kyc"] as const,
  list: (params?: { page?: number; limit?: number }) =>
    [...pendingKycQueryKeys.all, "list", params] as const,
};

export function usePendingKyc(params?: { page?: number; limit?: number }) {
  return useQuery<PendingKycRecord[]>({
    queryKey: pendingKycQueryKeys.list(params),
    queryFn: () => kycApi.getPendingKyc(params),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}
