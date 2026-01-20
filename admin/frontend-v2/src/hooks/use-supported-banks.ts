"use client";

import { useQuery } from "@tanstack/react-query";
import { paymentAccountsApi } from "@/lib/api/payment-accounts";
import { supportedBanksQueryKeys } from "./use-payment-account-actions";

export interface SupportedBank {
  name: string;
  value: string;
}

export function useSupportedBanks() {
  return useQuery<SupportedBank[]>({
    queryKey: supportedBanksQueryKeys.list(),
    queryFn: () => paymentAccountsApi.getSupportedBanks(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

