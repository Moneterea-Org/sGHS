import { useQuery } from "@tanstack/react-query";
import { paymentAccountsService, PaymentAccount } from "@/services/payment-accounts.service";

// Centralized query keys
const paymentAccountsQueryKeys = {
  all: ["payment-accounts"] as const,
  lists: () => [...paymentAccountsQueryKeys.all, "list"] as const,
};

// Get payment accounts (static data - rarely changes)
export function usePaymentAccounts(initialData?: PaymentAccount[] | null) {
  return useQuery<PaymentAccount[]>({
    queryKey: paymentAccountsQueryKeys.lists(),
    queryFn: () => paymentAccountsService.getPaymentAccounts(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 15, // 15 minutes - static data
    gcTime: 1000 * 60 * 60, // 60 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

