"use client";

import { useQuery } from "@tanstack/react-query";

import { kycApi, type FailedKycRecord } from "@/lib/api/kyc";

export const failedKycQueryKeys = {
  all: ["failed-kyc"] as const,
  list: (params?: { page?: number; limit?: number }) =>
    [...failedKycQueryKeys.all, "list", params] as const,
};

export function useFailedKyc(params?: { page?: number; limit?: number }) {
  return useQuery<FailedKycRecord[]>({
    queryKey: failedKycQueryKeys.list(params),
    queryFn: () => kycApi.getFailedKyc(params),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}
