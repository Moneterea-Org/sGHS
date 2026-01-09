"use client";

import { useRouter } from "next/navigation";
import { useState, useRef } from "react";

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

  // Generate idempotency key once per component mount
  // This ensures that retries use the same key, preventing duplicate mints
  const idempotencyKeyRef = useRef<string>(
    `mint-${Date.now()}-${typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15)}`
  );

  const handleMint = async (data: MintFormData) => {
    const response = await mintMutation.mutateAsync({
      amount: data.amount.toString(),
      chainId: data.chainId,
      walletId: data.walletId,
      fiatAccountId: data.fiatAccountId || "", // Will be set in handleFinalSubmit
      idempotencyKey: idempotencyKeyRef.current, // Use same key for all attempts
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
