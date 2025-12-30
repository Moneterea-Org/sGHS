"use client";

import React, { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Coins, ArrowRight, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

import { redeemFormSchema, redeemAmountSchema, type RedeemFormData } from "./schema";
import { BlockchainFiatAccountSelection } from "./blockchain-fiat-account-selection";
import { RedeemReview } from "./redeem-review";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import { useFullStats } from "@/hooks/use-user-stats";
import type { Chain } from "@/services/wallet.service";
import { walletService } from "@/services/wallet.service";
import type { FiatAccount } from "@/services/fiat-accounts.service";
import { fiatAccountsService } from "@/services/fiat-accounts.service";
import { useRedeemInitialize, useRedeemConfirm } from "@/hooks/use-redeem";
import type { RedeemInitializeResponse, RedeemConfirmResponse } from "@/services/redeem.service";

interface RedeemFormProps {
  availableBalance: number;
  initialStats?: ApiStatsResponse | null;
  onRedeem: (data: RedeemConfirmResponse) => void;
}

type RedeemStep = "amount" | "blockchain-fiat" | "review" | "confirming";

export function RedeemForm({ availableBalance, initialStats, onRedeem }: RedeemFormProps) {
  const [currentStep, setCurrentStep] = useState<RedeemStep>("amount");
  const [selectedChain, setSelectedChain] = useState<Chain | null>(null);
  const [selectedFiatAccount, setSelectedFiatAccount] = useState<FiatAccount | null>(null);
  const [initializeData, setInitializeData] = useState<RedeemInitializeResponse | null>(null);
  const [confirmData, setConfirmData] = useState<RedeemConfirmResponse | null>(null);

  const initializeMutation = useRedeemInitialize();
  const confirmMutation = useRedeemConfirm();

  // Use React Query for real-time balance updates from stats endpoint
  const { data: stats } = useFullStats(initialStats ?? undefined);
  
  // Use useState to ensure hydration matches server render
  // Start with initialStats value to match server, then update after mount
  const [currentBalance, setCurrentBalance] = React.useState(() => {
    // Use initialStats if available, otherwise fall back to availableBalance
    return initialStats?.token?.currentBalance ?? availableBalance;
  });

  // Update balance after mount to avoid hydration mismatch
  React.useEffect(() => {
    // Only update if stats data is available and different from initial
    if (stats?.token?.currentBalance !== undefined) {
      setCurrentBalance(stats.token.currentBalance);
    }
  }, [stats?.token?.currentBalance]);

  // Use amount schema for initial step
  const amountForm = useForm<{ amount: number }>({
    resolver: zodResolver(redeemAmountSchema),
    defaultValues: {
      amount: 0,
    },
  });

  // Full form for final submission
  const form = useForm<RedeemFormData>({
    resolver: zodResolver(redeemFormSchema),
    defaultValues: {
      amount: 0,
      chainId: "",
      walletId: "",
      fiatAccountId: "",
    },
  });

  const watchedAmount = amountForm.watch("amount") || form.watch("amount");
  const watchedChainId = form.watch("chainId");

  const handleAmountSubmit = async (data: { amount: number }) => {
    if (data.amount > currentBalance) {
      toast.error("Insufficient balance", {
        description: `You can only redeem up to ${formatCurrency(currentBalance, { currency: "sGHS" })}`,
      });
      return;
    }

    form.setValue("amount", data.amount);
    setCurrentStep("blockchain-fiat");
  };

  const handleChainSelect = async (chainId: string) => {
    form.setValue("chainId", chainId);
    // Fetch chain details
    try {
      const chains = await walletService.getActiveChains();
      const chain = chains.chains.find((c) => c.chainId === chainId);
      if (chain) {
        setSelectedChain(chain);
      }
    } catch (error) {
      console.error("Failed to fetch chain details:", error);
    }
  };

  const handleFiatAccountSelect = (account: FiatAccount) => {
    form.setValue("fiatAccountId", account.id);
    setSelectedFiatAccount(account);
  };

  // Ensure chain is loaded when we have a chainId
  useEffect(() => {
    const ensureChainLoaded = async () => {
      if (watchedChainId && !selectedChain) {
        try {
          const chains = await walletService.getActiveChains();
          const chain = chains.chains.find((c) => c.chainId === watchedChainId);
          if (chain) {
            setSelectedChain(chain);
          }
        } catch (error) {
          console.error("Failed to fetch chain details:", error);
        }
      }
    };
    
    ensureChainLoaded();
  }, [watchedChainId, selectedChain]);

  // Ensure fiat account is loaded when we have fiatAccountId
  useEffect(() => {
    const ensureFiatAccountLoaded = async () => {
      const fiatAccountId = form.watch("fiatAccountId");
      if (fiatAccountId && !selectedFiatAccount) {
        try {
          const accounts = await fiatAccountsService.getFiatAccounts();
          const account = accounts.find((a) => a.id === fiatAccountId);
          if (account) {
            setSelectedFiatAccount(account);
          }
        } catch (error) {
          console.error("Failed to fetch fiat account details:", error);
        }
      }
    };
    
    ensureFiatAccountLoaded();
  }, [form.watch("fiatAccountId"), selectedFiatAccount]);

  // Handler for continue button (navigates to review)
  const handleContinueToReview = async () => {
    const chainId = form.watch("chainId");
    const fiatAccountId = form.watch("fiatAccountId");
    const amount = form.watch("amount");

    if (!chainId || !fiatAccountId || !amount) {
      toast.error("Please select blockchain network and fiat account");
      return;
    }

    // We need a walletId - for redeem, we'll need to get the user's default wallet for the chain
    try {
      // Get user's wallets and find one for the selected chain
      const wallets = await walletService.getWallets();
      const chainWallet = wallets.wallets.find(
        (w) => w.preferredChainId === chainId && w.isVerified && w.isActive
      );

      if (!chainWallet) {
        toast.error("No verified wallet found for this chain. Please add a wallet first.");
        return;
      }

      form.setValue("walletId", chainWallet.id);

      // Now initialize the redemption to get preview
      setCurrentStep("review");
      
      // Fetch initialize data
      const initResponse = await initializeMutation.mutateAsync({
        chainId,
        cryptoAmount: amount,
        walletId: chainWallet.id,
        fiatAccountId,
      });

      setInitializeData(initResponse);
    } catch (error: any) {
      console.error("Failed to initialize redemption:", error);
      // Error is handled by the mutation hook
      setCurrentStep("blockchain-fiat");
    }
  };

  const handleConfirm = async () => {
    const chainId = form.watch("chainId");
    const fiatAccountId = form.watch("fiatAccountId");
    const amount = form.watch("amount");
    const walletId = form.watch("walletId");

    if (!chainId || !fiatAccountId || !amount || !walletId) {
      toast.error("Missing required information");
      return;
    }

    setCurrentStep("confirming");

    try {
      const confirmResponse = await confirmMutation.mutateAsync({
        chainId,
        cryptoAmount: amount,
        walletId,
        fiatAccountId,
      });

      setConfirmData(confirmResponse);
      onRedeem(confirmResponse);
    } catch (error: any) {
      console.error("Failed to confirm redemption:", error);
      setCurrentStep("review");
      // Error is handled by the mutation hook
    }
  };

  if (currentStep === "blockchain-fiat") {
    return (
      <BlockchainFiatAccountSelection
        selectedChainId={watchedChainId}
        selectedFiatAccountId={form.watch("fiatAccountId") || null}
        onChainSelect={handleChainSelect}
        onFiatAccountSelect={handleFiatAccountSelect}
        onBack={() => setCurrentStep("amount")}
        onContinue={handleContinueToReview}
      />
    );
  }

  if (currentStep === "review" || currentStep === "confirming") {
    return (
      <RedeemReview
        amount={watchedAmount}
        chain={selectedChain}
        fiatAccount={selectedFiatAccount}
        initializeData={initializeData}
        onBack={() => setCurrentStep("blockchain-fiat")}
        onConfirm={handleConfirm}
        isConfirming={currentStep === "confirming"}
      />
    );
  }

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Coins className="h-6 w-6 text-primary" />
          Redeem sGHS Tokens
        </CardTitle>
        <CardDescription>
          Convert your sGHS tokens back to GHS in your fiat account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Available Balance */}
        <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
              <p className="text-2xl font-semibold tabular-nums">
                {formatCurrency(currentBalance, { currency: "sGHS" })}
              </p>
            </div>
            <Coins className="h-8 w-8 text-muted-foreground" />
          </div>
        </div>

        <Separator />

        {/* Amount Input */}
        <Form {...amountForm}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              amountForm.handleSubmit((data) => {
                handleAmountSubmit(data);
              }, (errors) => {
                console.log("Form validation errors:", errors);
                toast.error("Please enter a valid amount");
              })();
            }}
            className="space-y-6"
          >
            <FormField
              control={amountForm.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount to Redeem</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={currentBalance}
                        placeholder="0.00"
                        className="text-lg font-medium pr-20"
                        {...field}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          field.onChange(value);
                        }}
                        value={field.value || ""}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <span className="text-sm font-medium text-muted-foreground">sGHS</span>
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage />
                  {watchedAmount > currentBalance && (
                    <Alert variant="destructive" className="mt-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Amount exceeds available balance. Maximum: {formatCurrency(currentBalance, { currency: "sGHS" })}
                      </AlertDescription>
                    </Alert>
                  )}
                </FormItem>
              )}
            />

            {/* Conversion Preview */}
            {watchedAmount > 0 && (
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">You will receive</span>
                    <span className="font-semibold text-primary">
                      {formatCurrency(watchedAmount * 0.99, { currency: "GHS" })}
                      <span className="text-xs text-muted-foreground ml-1">(estimated, 1% fee)</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Exchange rate</span>
                    <span>1 sGHS ≈ 0.99 GHS (after fees)</span>
                  </div>
                </div>
              </div>
            )}

            <Separator />

            {/* Info Alert */}
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription className="text-sm">
                <strong>Redeem Process:</strong> You'll send sGHS to a burn address, and receive GHS in your selected fiat account within 2-48 hours.
              </AlertDescription>
            </Alert>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={!watchedAmount || watchedAmount <= 0 || watchedAmount > currentBalance}
            >
              Proceed
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

