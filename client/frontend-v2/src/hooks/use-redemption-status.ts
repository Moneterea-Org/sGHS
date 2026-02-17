"use client";

import { useQuery } from "@tanstack/react-query";

import { redeemsApi, type Redemption, type RedemptionStatus } from "@/lib/api/redeems";

const redemptionStatusQueryKeys = {
  detail: (redemptionId: string) => ["redemption-status", redemptionId] as const,
};

/**
 * Poll redemption status for a single redemptionId.
 * Uses getAll and filters client-side until a dedicated endpoint exists.
 */
export function useRedemptionStatus(redemptionId?: string) {
  return useQuery({
    queryKey: redemptionStatusQueryKeys.detail(redemptionId ?? "unknown"),
    queryFn: async (): Promise<Redemption | undefined> => {
      if (!redemptionId) return undefined;
      const redemptions = await redeemsApi.getAll();
      return redemptions.find((r) => r.id === redemptionId);
    },
    enabled: Boolean(redemptionId),
    staleTime: 0,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 5000;
      const terminal: RedemptionStatus[] = ["COMPLETED", "FAILED", "CANCELLED"];
      return terminal.includes(data.status) ? false : 5000;
    },
  });
}

