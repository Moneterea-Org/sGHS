"use client";

import { useRouter } from "next/navigation";

import { useMint } from "@/hooks/use-mint";
import type { UserBalances } from "@/services/balances.service";

import { MintForm } from "./mint-form";
import { MintFormData } from "./schema";

interface MintFormClientProps {
  initialBalance: number;
  initialBalances?: UserBalances | null;
}

export function MintFormClient({
  initialBalance,
  initialBalances,
}: MintFormClientProps) {
  const router = useRouter();
  const mintMutation = useMint();

  const handleMint = async (data: MintFormData) => {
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
    />
  );
}
