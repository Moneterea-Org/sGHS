"use client";

import { useQuery } from "@tanstack/react-query";

import { redeemsApi, type RedemptionStatusResponse, type RedemptionStatus } from "@/lib/api/redeems";

const redemptionStatusQueryKeys = {
  detail: (redemptionId: string) => ["redemption-status", redemptionId] as const,
};

/**
 * Get redemption status with burn address from dedicated endpoint.
 * Polls automatically until terminal state.
 */
export function useRedemptionStatus(redemptionId?: string) {
  return useQuery({
    queryKey: redemptionStatusQueryKeys.detail(redemptionId ?? "unknown"),
    queryFn: async (): Promise<RedemptionStatusResponse | undefined> => {
      if (!redemptionId) return undefined;
      return redeemsApi.getStatus(redemptionId);
    },
    enabled: Boolean(redemptionId),
    staleTime: 0,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 5000;
      const terminal: RedemptionStatus[] = ["COMPLETED", "FAILED", "CANCELLED", "REJECTED"];
      return terminal.includes(data.status) ? false : 5000;
    },
  });
}

