"use client";

import { useQuery } from "@tanstack/react-query";

import { fiatTransactionsApi, type PendingDepositsResponse } from "@/lib/api/fiat-transactions";

export const pendingDepositsQueryKeys = {
  all: ["pending-deposits"] as const,
  list: (params?: { limit?: number; offset?: number; userId?: string }) =>
    [...pendingDepositsQueryKeys.all, "list", params] as const,
};

export function usePendingDepositsList(params?: { limit?: number; offset?: number; userId?: string }) {
  return useQuery<PendingDepositsResponse>({
    queryKey: pendingDepositsQueryKeys.list(params),
    queryFn: () => fiatTransactionsApi.getPendingDeposits(params),
    staleTime: 30 * 1000,
  });
}
