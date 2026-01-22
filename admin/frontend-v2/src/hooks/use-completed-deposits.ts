"use client";

import { useQuery } from "@tanstack/react-query";

import { fiatTransactionsApi, type CompletedDepositsResponse } from "@/lib/api/fiat-transactions";

export const completedDepositsQueryKeys = {
  all: ["completed-deposits"] as const,
  list: (params?: { limit?: number; offset?: number; userId?: string }) =>
    [...completedDepositsQueryKeys.all, "list", params] as const,
};

export function useCompletedDepositsList(params?: { limit?: number; offset?: number; userId?: string }) {
  return useQuery<CompletedDepositsResponse>({
    queryKey: completedDepositsQueryKeys.list(params),
    queryFn: () => fiatTransactionsApi.getCompletedDeposits(params),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}
