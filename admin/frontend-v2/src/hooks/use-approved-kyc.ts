"use client";

import { useQuery } from "@tanstack/react-query";

import { kycApi, type ApprovedKycRecord } from "@/lib/api/kyc";

export const approvedKycQueryKeys = {
  all: ["approved-kyc"] as const,
  list: (params?: { page?: number; limit?: number }) =>
    [...approvedKycQueryKeys.all, "list", params] as const,
};

export function useApprovedKyc(params?: { page?: number; limit?: number }) {
  return useQuery<ApprovedKycRecord[]>({
    queryKey: approvedKycQueryKeys.list(params),
    queryFn: () => kycApi.getApprovedKyc(params),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}
