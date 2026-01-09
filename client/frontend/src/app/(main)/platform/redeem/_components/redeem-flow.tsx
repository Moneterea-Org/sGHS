"use client";

import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useRedeemFlow } from "./hooks/use-redeem-flow";
import { useRedeemInitialize, useRedeemConfirm } from "@/hooks/use-redeem";
import { walletService, type Chain } from "@/services/wallet.service";
import { StepProgress } from "./shared/step-progress";
import { ChainSelectionStep } from "./chain-selection-step";
import { AmountInputStep } from "./steps/amount-input-step";
import { WalletSelectionStep } from "./steps/wallet-selection-step";
import { FiatAccountSelectionStep } from "./fiat-account-selection-step";
import { RedeemReview } from "./redeem-review";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import type { UserBalances } from "@/services/balances.service";
import type { RedeemConfirmResponse } from "@/services/redeem.service";
import { useFeeStructure } from "./hooks/use-redeem-data";

interface RedeemFlowProps {
  availableBalance: number;
  initialStats?: ApiStatsResponse | null;
  initialBalances?: UserBalances | null;
  onRedeem: (data: RedeemConfirmResponse) => void;
}

export function RedeemFlow({
  availableBalance,
  initialStats,
  initialBalances,
  onRedeem,
}: RedeemFlowProps) {
  const { data: feeStructure } = useFeeStructure();
  const feeRate = feeStructure?.processingFeeRate ?? 0.01;

  const flow = useRedeemFlow(
    initialBalances?.token?.perChain ?? [],
    feeRate
  );

  const initializeMutation = useRedeemInitialize();
  const confirmMutation = useRedeemConfirm();

  // Note: Chain selection auto-advances in handleChainSelect

  // Note: Amount step requires user to click continue button

  const handleChainSelect = (chain: Chain) => {
    flow.setChain(chain);
    // Auto-advance to amount step
    flow.setStep("amount");
  };

  const handleAmountContinue = () => {
    const validation = flow.validateStep();
    if (!validation.isValid) {
      toast.error(validation.error || "Please fix the errors");
      return;
    }
    flow.setStep("wallet");
  };

  const handleWalletContinue = () => {
    const validation = flow.validateStep();
    if (!validation.isValid) {
      toast.error(validation.error || "Please fix the errors");
      return;
    }
    flow.setStep("fiat-account");
  };

  const handleFiatAccountContinue = async () => {
    // Prevent multiple clicks
    if (initializeMutation.isPending) {
      return;
    }

    const validation = flow.validateStep();
    if (!validation.isValid) {
      toast.error(validation.error || "Please fix the errors");
      return;
    }

    // Ensure wallet is selected
    if (!flow.selectedWallet) {
      try {
        const wallets = await walletService.getWallets();
        const chainWallet = wallets.wallets.find(
          (w) =>
            w.preferredChainId === flow.selectedChain?.chainId &&
            w.isVerified &&
            w.isActive
        );

        if (!chainWallet) {
          toast.error("No verified wallet found for this chain");
          return;
        }

        flow.setWallet(chainWallet);
      } catch (error: any) {
        toast.error("Failed to load wallets");
        return;
      }
    }

    // Initialize redemption to get preview
    try {
      await initializeMutation.mutateAsync({
        chainId: flow.selectedChain!.chainId,
        cryptoAmount: flow.amount,
        walletId: flow.selectedWallet!.id,
        fiatAccountId: flow.selectedFiatAccount!.id,
      });

      // Advance to review step after successful initialization
      flow.setStep("review");
    } catch (error: any) {
      // Error is handled by mutation hook
      console.error("Failed to initialize redemption:", error);
    }
  };

  const handleConfirm = async () => {
    const validation = flow.validateStep();
    if (!validation.isValid) {
      toast.error(validation.error || "Missing required information");
      return;
    }

    flow.setStep("confirming");

    try {
      const confirmResponse = await confirmMutation.mutateAsync({
        chainId: flow.selectedChain!.chainId,
        cryptoAmount: flow.amount,
        walletId: flow.selectedWallet!.id,
        fiatAccountId: flow.selectedFiatAccount!.id,
      });

      onRedeem(confirmResponse);
    } catch (error: any) {
      console.error("Failed to confirm redemption:", error);
      flow.setStep("review");
    }
  };

  // Render current step
  const renderStep = () => {
    switch (flow.currentStep) {
      case "chain":
        return (
          <ChainSelectionStep
            selectedChainId={flow.selectedChain?.chainId ?? ""}
            onChainSelect={handleChainSelect}
            onBack={() => {}}
            perChainBalances={flow.perChainBalances}
          />
        );

      case "amount":
        return (
          <AmountInputStep
            selectedChain={flow.selectedChain}
            availableBalance={flow.availableBalance}
            amount={flow.amount}
            fees={flow.fees}
            onAmountChange={flow.setAmount}
            onBack={flow.previousStep}
            onContinue={handleAmountContinue}
          />
        );

      case "wallet":
        return (
          <WalletSelectionStep
            selectedChain={flow.selectedChain}
            selectedWalletId={flow.selectedWallet?.id ?? null}
            onWalletSelect={flow.setWallet}
            onBack={flow.previousStep}
            onContinue={handleWalletContinue}
          />
        );

      case "fiat-account":
        return (
          <FiatAccountSelectionStep
            selectedFiatAccountId={flow.selectedFiatAccount?.id ?? null}
            onFiatAccountSelect={flow.setFiatAccount}
            onBack={flow.previousStep}
            onContinue={handleFiatAccountContinue}
            isInitializing={initializeMutation.isPending}
          />
        );

      case "review":
      case "confirming":
        // Show loading if initializing
        if (initializeMutation.isPending) {
          return (
            <Card className="border-none shadow-lg">
              <CardContent className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </CardContent>
            </Card>
          );
        }

        // Show review if we have initialize data
        if (initializeMutation.data) {
          return (
            <RedeemReview
              amount={flow.amount}
              chain={flow.selectedChain}
              fiatAccount={flow.selectedFiatAccount}
              initializeData={initializeMutation.data}
              onBack={flow.previousStep}
              onConfirm={handleConfirm}
              isConfirming={flow.currentStep === "confirming" || confirmMutation.isPending}
            />
          );
        }

        // If we reach here, something went wrong - show error
        return (
          <Card className="border-none shadow-lg">
            <CardContent className="py-12">
              <Alert variant="destructive">
                <AlertDescription>
                  Failed to load redemption preview. Please go back and try again.
                </AlertDescription>
              </Alert>
              <Button onClick={flow.previousStep} className="w-full mt-4" variant="outline">
                Go Back
              </Button>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      {flow.currentStep !== "confirming" && (
        <StepProgress currentStep={flow.currentStep} />
      )}

      {/* Current Step */}
      {renderStep()}
    </div>
  );
}

