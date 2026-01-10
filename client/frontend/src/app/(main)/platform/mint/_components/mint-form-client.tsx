"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useMint } from "@/hooks/use-mint";
import type { UserBalances } from "@/services/balances.service";
import { formatCurrency } from "@/lib/utils";

import { MintForm } from "./mint-form";
import { MintFormData } from "./schema";

interface MintFormClientProps {
  initialBalance: number;
  initialBalances?: UserBalances | null;
  dailyMintRemaining?: number;
  monthlyMintRemaining?: number;
  singleMintLimit?: number;
}

export function MintFormClient({
  initialBalance,
  initialBalances,
  dailyMintRemaining = 0,
  monthlyMintRemaining = 0,
  singleMintLimit = 0,
}: MintFormClientProps) {
  const router = useRouter();
  const mintMutation = useMint();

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
      availableBalance={initialBalance}
      initialBalances={initialBalances}
      onMint={handleMint}
      dailyMintRemaining={dailyMintRemaining}
      monthlyMintRemaining={monthlyMintRemaining}
      singleMintLimit={singleMintLimit}
    />
  );
}
