"use client";

import { useQuery } from "@tanstack/react-query";
import { paymentAccountsApi, type PaymentAccount, type PaymentMethod } from "@/lib/api/payment-accounts";

export const paymentAccountsQueryKeys = {
  all: ["payment-accounts"] as const,
  lists: () => [...paymentAccountsQueryKeys.all, "list"] as const,
  list: (filters?: { paymentMethod?: PaymentMethod; includeInactive?: boolean }) =>
    [...paymentAccountsQueryKeys.lists(), filters] as const,
  details: () => [...paymentAccountsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...paymentAccountsQueryKeys.details(), id] as const,
};

export function usePaymentAccounts(
  initialData?: PaymentAccount[],
  initialDataUpdatedAt?: number,
  paymentMethod?: PaymentMethod,
  includeInactive?: boolean,
) {
  return useQuery<PaymentAccount[]>({
    queryKey: paymentAccountsQueryKeys.list({ paymentMethod, includeInactive }),
    queryFn: () => paymentAccountsApi.getAll(paymentMethod, includeInactive),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 60 seconds
  });
}

