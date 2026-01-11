"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useMemo } from "react";

import { useMint } from "@/hooks/use-mint";
import { useBalances } from "@/hooks/use-balances";
import { useLimits } from "@/hooks/use-limits";
import type { UserBalances } from "@/services/balances.service";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

import { MintForm } from "./mint-form";
import { MintFormData } from "./schema";

interface MintFormClientProps {
  initialBalance?: number;
  initialBalances?: UserBalances | null;
  dailyMintRemaining?: number;
  monthlyMintRemaining?: number;
  singleMintLimit?: number;
  limitsData?: any;
}

export function MintFormClient({
  initialBalance: initialBalanceProp,
  initialBalances: initialBalancesProp,
  dailyMintRemaining: dailyMintRemainingProp,
  monthlyMintRemaining: monthlyMintRemainingProp,
  singleMintLimit: singleMintLimitProp,
  limitsData: initialLimitsData,
}: MintFormClientProps = {}) {
  const router = useRouter();
  const mintMutation = useMint();

  // Fetch data client-side using React Query
  const { data: balances, isLoading: isLoadingBalances } = useBalances(initialBalancesProp ?? undefined);
  const { data: limitsData, isLoading: isLoadingLimits } = useLimits(initialLimitsData ?? null);

  // Calculate values from fetched data
  const availableBalance = useMemo(() => {
    if (initialBalanceProp !== undefined) return initialBalanceProp;
    return balances?.fiat?.available ?? 0;
  }, [initialBalanceProp, balances]);

  const dailyMintRemaining = useMemo(() => {
    if (dailyMintRemainingProp !== undefined) return dailyMintRemainingProp;
    if (limitsData?.dailyMintRemaining !== undefined && limitsData?.dailyMintRemaining !== null) {
      return parseFloat(String(limitsData.dailyMintRemaining));
    }
    const dailyLimit = parseFloat(String(limitsData?.dailyMintLimit || "0"));
    const dailyUsed = parseFloat(String(limitsData?.dailyMintUsed || limitsData?.dailyMinted || "0"));
    return Math.max(0, dailyLimit - dailyUsed);
  }, [dailyMintRemainingProp, limitsData]);

  const monthlyMintRemaining = useMemo(() => {
    if (monthlyMintRemainingProp !== undefined) return monthlyMintRemainingProp;
    if (limitsData?.monthlyMintRemaining !== undefined && limitsData?.monthlyMintRemaining !== null) {
      return parseFloat(String(limitsData.monthlyMintRemaining));
    }
    const monthlyLimit = parseFloat(String(limitsData?.monthlyMintLimit || "0"));
    const monthlyUsed = parseFloat(String(limitsData?.monthlyMintUsed || limitsData?.monthlyMinted || "0"));
    return Math.max(0, monthlyLimit - monthlyUsed);
  }, [monthlyMintRemainingProp, limitsData]);

  const singleMintLimit = useMemo(() => {
    if (singleMintLimitProp !== undefined) return singleMintLimitProp;
    return parseFloat(String(limitsData?.singleMintLimit || "0"));
  }, [singleMintLimitProp, limitsData]);

  // Show loading state while data is being fetched
  if ((isLoadingBalances || isLoadingLimits) && !initialBalancesProp && !initialLimitsData) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const handleMint = async (data: MintFormData) => {
    // Validate limits before submission
    const amount = data.amount;

    console.log("Validating mint limits in handleMint:", {
      amount,
      dailyMintRemaining,
      monthlyMintRemaining,
      singleMintLimit,
    });

    // Check if daily limit is 0 (no limit configured) vs remaining is 0 (limit reached)
    if (dailyMintRemaining <= 0) {
      if (dailyMintRemaining === 0 && singleMintLimit === 0 && monthlyMintRemaining === 0) {
        // All limits are 0 - likely a configuration issue
        console.error("All mint limits are 0 - configuration issue");
        toast.error("Mint limits not configured", {
          description: "Your account mint limits are not configured. Please contact support.",
        });
      } else {
        // Limit exists but has been reached
        toast.error("Daily mint limit reached", {
          description: `You have reached your daily mint limit. Please try again tomorrow.`,
        });
      }
      return;
    }

    if (monthlyMintRemaining <= 0) {
      toast.error("Monthly mint limit reached", {
        description: "You have reached your monthly mint limit. Please try again next month.",
      });
      return;
    }

    if (singleMintLimit > 0 && amount > singleMintLimit) {
      toast.error("Amount exceeds single transaction limit", {
        description: `Maximum amount per transaction is ${formatCurrency(singleMintLimit, { currency: "GHS" })}`,
      });
      return;
    }

    if (amount > dailyMintRemaining) {
      toast.error("Amount exceeds daily mint limit", {
        description: `You can only mint up to ${formatCurrency(dailyMintRemaining, { currency: "GHS" })} today.`,
      });
      return;
    }

    if (amount > monthlyMintRemaining) {
      toast.error("Amount exceeds monthly mint limit", {
        description: `You can only mint up to ${formatCurrency(monthlyMintRemaining, { currency: "GHS" })} this month.`,
      });
      return;
    }

    const response = await mintMutation.mutateAsync({
      amount: data.amount.toString(),
      chainId: data.chainId,
      walletId: data.walletId,
      fiatAccountId: data.fiatAccountId || "", // Will be set in handleFinalSubmit
    });

    // Redirect to success page with mint ID
    if (response?.id) {
      router.push(`/platform/mint/${response.id}/success`);
    }
  };

  return (
    <MintForm
      availableBalance={availableBalance}
      initialBalances={balances ?? initialBalancesProp ?? null}
      onMint={handleMint}
      dailyMintRemaining={dailyMintRemaining}
      monthlyMintRemaining={monthlyMintRemaining}
      singleMintLimit={singleMintLimit}
    />
  );
}
