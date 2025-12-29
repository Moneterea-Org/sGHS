"use client";

import { useRouter } from "next/navigation";
import { RedeemForm } from "./redeem-form";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import type { RedeemConfirmResponse } from "@/services/redeem.service";

interface RedeemFormClientProps {
  initialBalance: number;
  initialStats?: ApiStatsResponse | null;
}

export function RedeemFormClient({ initialBalance, initialStats }: RedeemFormClientProps) {
  const router = useRouter();

  const handleRedeem = async (confirmData: RedeemConfirmResponse) => {
    // Store confirm data in localStorage for the success page
    if (confirmData?.redemptionId) {
      localStorage.setItem(`redeem_${confirmData.redemptionId}`, JSON.stringify(confirmData));
      // Redirect to success page with redemption ID
      router.push(`/platform/redeem/${confirmData.redemptionId}/success`);
    }
  };

  return <RedeemForm availableBalance={initialBalance} initialStats={initialStats} onRedeem={handleRedeem} />;
}

