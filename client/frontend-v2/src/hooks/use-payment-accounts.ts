// hooks/use-payment-accounts.ts
import { useQuery } from "@tanstack/react-query";
import {
  paymentAccountsApi,
  type PaymentAccount,
  type PaymentMethod,
} from "@/lib/api/payment-accounts";

export const paymentAccountsQueryKeys = {
  all: ["paymentAccounts"] as const,
  lists: () => [...paymentAccountsQueryKeys.all, "list"] as const,
  // When paymentMethod is undefined, use lists() key directly (for "all accounts")
  // When paymentMethod is provided, include it in the key
  list: (paymentMethod?: PaymentMethod) =>
    paymentMethod
      ? [...paymentAccountsQueryKeys.lists(), paymentMethod]
      : paymentAccountsQueryKeys.lists(),
  details: () => [...paymentAccountsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...paymentAccountsQueryKeys.details(), id] as const,
};

export function usePaymentAccounts(
  paymentMethod?: PaymentMethod,
  initialData?: PaymentAccount[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: paymentAccountsQueryKeys.list(paymentMethod),
    queryFn: () => paymentAccountsApi.getAll(paymentMethod),
    initialData,
    initialDataUpdatedAt,
    staleTime: 0, // Always consider data stale to allow cache updates
    refetchInterval: 60 * 1000, // 1 minute
    // Refetch on mount to ensure we get latest data after mutations
    refetchOnMount: true,
  });
}

export function usePaymentAccount(
  id: string,
  initialData?: PaymentAccount
) {
  return useQuery({
    queryKey: paymentAccountsQueryKeys.detail(id),
    queryFn: () => paymentAccountsApi.getById(id),
    initialData,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  });
}

