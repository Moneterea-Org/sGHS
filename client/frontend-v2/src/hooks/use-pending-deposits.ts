// hooks/use-pending-deposits.ts
import { useQuery } from "@tanstack/react-query";
import { depositsApi, type Deposit, PENDING_DEPOSIT_STATUSES } from "@/lib/api/deposits";

export const pendingDepositsQueryKeys = {
  all: ["deposits", "pending"] as const,
  list: () => [...pendingDepositsQueryKeys.all, "list"] as const,
};

/**
 * Fetch deposits that are still pending verification (PENDING, AWAITING_PAYMENT, PROCESSING)
 */
export function usePendingDeposits() {
  return useQuery({
    queryKey: pendingDepositsQueryKeys.list(),
    queryFn: async (): Promise<Deposit[]> => {
      // Fetch all deposits and filter client-side for pending statuses
      // (backend may only support single status filter)
      const allDeposits = await depositsApi.getAll();
      return allDeposits.filter((d) =>
        PENDING_DEPOSIT_STATUSES.includes(d.status)
      );
    },
    staleTime: 30 * 1000, // 30 seconds
  });
}
