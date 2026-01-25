"use client";

import { useQuery } from "@tanstack/react-query";
import { paymentAccountsApi } from "@/lib/api/payment-accounts";
import { supportedBanksQueryKeys } from "./use-payment-account-actions";

export interface SupportedBank {
  name: string;
  value: string;
}

export function useSupportedBanks(enabled: boolean = true) {
  return useQuery<SupportedBank[]>({
    queryKey: supportedBanksQueryKeys.list(),
    queryFn: () => paymentAccountsApi.getSupportedBanks(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled,
    retry: false, // Don't retry on 404 errors
    throwOnError: false, // Don't throw errors, just return them in the query result
  });
}

