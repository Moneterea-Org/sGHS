"use client";

import { useQuery } from "@tanstack/react-query";

import { kycApi, type KycStatsResponse } from "@/lib/api/kyc";

export const kycStatsQueryKeys = {
  all: ["kyc-stats"] as const,
  stats: () => [...kycStatsQueryKeys.all, "stats"] as const,
};

export function useKycStats(initialData?: KycStatsResponse, initialDataUpdatedAt?: number) {
  return useQuery<KycStatsResponse>({
    queryKey: kycStatsQueryKeys.stats(),
    queryFn: () => kycApi.getKycStats(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

