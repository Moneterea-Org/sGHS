"use client";

import { useRouter } from "next/navigation";
import { RedeemFlow } from "./redeem-flow";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import type { RedeemConfirmResponse } from "@/services/redeem.service";
import type { UserBalances } from "@/services/balances.service";

interface RedeemFormClientProps {
  initialBalance: number;
  initialStats?: ApiStatsResponse | null;
  initialBalances?: UserBalances | null;
}

export function RedeemFormClient({ initialBalance, initialStats, initialBalances }: RedeemFormClientProps) {
  const router = useRouter();

  const handleRedeem = async (confirmData: RedeemConfirmResponse) => {
    // Store confirm data in localStorage for the success page
    if (confirmData?.redemptionId) {
      localStorage.setItem(`redeem_${confirmData.redemptionId}`, JSON.stringify(confirmData));
      // Redirect to success page with redemption ID
      router.push(`/platform/redeem/${confirmData.redemptionId}/success`);
    }
  };

  return <RedeemFlow availableBalance={initialBalance} initialStats={initialStats} initialBalances={initialBalances} onRedeem={handleRedeem} />;
}

