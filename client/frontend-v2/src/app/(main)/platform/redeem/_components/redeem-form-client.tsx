"use client";

import { useState, useMemo, useRef, useEffect, type MouseEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Wallet as WalletIcon,
  Network,
  Coins,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
} from "lucide-react";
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
import { useBalances } from "@/hooks/use-balances";
import { useActiveChains } from "@/hooks/use-active-chains";
import { useWallets } from "@/hooks/use-wallets";
import { useFiatAccounts } from "@/hooks/use-fiat-accounts";
import { useInitializeRedeem, useConfirmRedeem } from "@/hooks/use-redeem";
import { useLimits, usePerChainRedemptionLimits } from "@/hooks/use-limits";
import { formatCurrency } from "@/lib/utils";
import { createRedeemFormSchema, parseCryptoAmountString, type RedeemFormData } from "./schema";
import type { BalancesResponse } from "@/lib/api/balances";
import type { Chain } from "@/lib/api/wallets";
import type { Wallet } from "@/lib/api/wallets";
import type { FiatAccount } from "@/lib/api/fiat-accounts";
import { ScrollableWalletSelector } from "@/components/ui/scroll-selector";
import { ScrollableFiatAccountSelector } from "@/components/ui/scroll-fiat-account-selector";
import { CheckCircle2 as CheckIcon } from "lucide-react";

const REDEEM_LOG = "[Redeem]";

function redeemLog(checkpoint: string, data: Record<string, unknown>) {
  console.log(REDEEM_LOG, checkpoint, data);
}

const STEPS = [
  {
    id: 1,
    title: "Network",
    description: "Select blockchain",
    icon: Network,
  },
  {
    id: 2,
    title: "Amount",
    description: "Enter amount",
    icon: Coins,
  },
  {
    id: 3,
    title: "Wallet",
    description: "Choose wallet",
    icon: WalletIcon,
  },
  {
    id: 4,
    title: "Account",
    description: "Select account",
    icon: CreditCard,
  },
  {
    id: 5,
    title: "Review",
    description: "Confirm redeem",
    icon: CheckCircle2,
  },
];

interface RedeemFormClientProps {
  initialBalances?: BalancesResponse | null;
  initialChains?: Chain[];
  initialWallets?: Wallet[];
  initialFiatAccounts?: FiatAccount[];
  initialDataUpdatedAt?: number;
}

export function RedeemFormClient({
  initialBalances,
  initialChains,
  initialWallets,
  initialFiatAccounts,
  initialDataUpdatedAt,
}: RedeemFormClientProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [previewData, setPreviewData] = useState<any>(null);

  const { data: balances, isLoading: balancesLoading } = useBalances(initialBalances, initialDataUpdatedAt);
  const { data: chains, isLoading: chainsLoading } = useActiveChains(initialChains);
  const { data: wallets, isLoading: walletsLoading } = useWallets(initialWallets, initialDataUpdatedAt);
  const { data: fiatAccounts, isLoading: fiatAccountsLoading } = useFiatAccounts(undefined, initialFiatAccounts, initialDataUpdatedAt);
  const { data: limits } = useLimits();
  const { data: perChainRedemptionLimits } = usePerChainRedemptionLimits();
  const initializeMutation = useInitializeRedeem();
  const confirmMutation = useConfirmRedeem();

  // Tier limits from API (defined early, before watched values)
  const minimumRedemption = limits?.minimumSingleRedemption ?? 10;
  const singleRedemptionLimit = limits?.singleRedemptionLimit ?? 0;
  const dailyRedemptionLimit = limits?.dailyRedemptionLimit ?? 0;
  const dailyRedemptionRemaining = limits?.dailyRedemptionRemaining ?? 0;
  // Preliminary max for schema (use tier limit when remaining is 0 so schema has a valid upper bound)
  const preliminaryMaxAmount = dailyRedemptionRemaining > 0 ? dailyRedemptionRemaining : (dailyRedemptionLimit > 0 ? dailyRedemptionLimit : 1000000);

  const isBootstrapping =
    (balancesLoading && !balances) ||
    (chainsLoading && !chains) ||
    (walletsLoading && !wallets) ||
    (fiatAccountsLoading && !fiatAccounts);

  // Get available balance for selected chain (will be updated after form is created)
  const getAvailableBalance = (chainId: string) => {
    if (!chainId || !balances?.token?.perChain) return 0;
    const chainBalance = balances.token.perChain.find(
      (chain) => chain.chainId === chainId
    );
    return chainBalance?.balance ?? 0;
  };

  const form = useForm<RedeemFormData>({
    resolver: zodResolver(createRedeemFormSchema(preliminaryMaxAmount)), // Max based on tier limits
    defaultValues: {
      chainId: "",
      cryptoAmount: "",
      walletId: "",
      fiatAccountId: "",
    },
  });

  const watchedChainId = form.watch("chainId");
  const watchedCryptoAmount = form.watch("cryptoAmount");
  const watchedWalletId = form.watch("walletId");
  const watchedFiatAccountId = form.watch("fiatAccountId");

  // Get available balance for selected chain (needed for effective max)
  const availableBalance = useMemo(() => {
    return getAvailableBalance(watchedChainId);
  }, [watchedChainId, balances]);

  // Per-chain availability for selected chain (after watchedChainId is defined)
  const selectedChainLimit = perChainRedemptionLimits?.find(c => c.chainId === watchedChainId);
  // Per-chain availability (min of tier limit and net minted - redeemed)
  const perChainAvailable = selectedChainLimit?.available ?? dailyRedemptionRemaining;
  // Daily cap: use remaining for today, not the tier limit
  const dailyCap = dailyRedemptionRemaining >= 0 ? dailyRedemptionRemaining : dailyRedemptionLimit;
  // Max from limits = min(per-chain available, daily remaining); also cap by balance (can't redeem more than you have)
  const limitBasedMax = Math.min(perChainAvailable, dailyCap);
  const maxFromLimitOrBalance = limitBasedMax > 0
    ? Math.min(limitBasedMax, availableBalance)
    : (availableBalance > 0 ? availableBalance : 0);
  // Effective max = min(single-tx limit, limit/balance-based max); fallback to single limit when no remaining
  const maxRedemptionAmount = maxFromLimitOrBalance > 0
    ? Math.min(singleRedemptionLimit, maxFromLimitOrBalance)
    : singleRedemptionLimit;

  // Filter wallets by selected chain and only show verified wallets
  const filteredWallets = useMemo(() => {
    if (!watchedChainId) return [];
    return wallets?.filter(
      (wallet) => wallet.preferredChainId === watchedChainId && wallet.isVerified
    ) ?? [];
  }, [watchedChainId, wallets]);

  // Reset wallet if it doesn't match the selected chain
  useEffect(() => {
    if (watchedChainId && watchedWalletId) {
      const selectedWallet = wallets?.find((w) => w.id === watchedWalletId);
      if (selectedWallet && selectedWallet.preferredChainId !== watchedChainId) {
        form.setValue("walletId", "");
      }
    }
  }, [watchedChainId, watchedWalletId, wallets, form]);

  // Filter chains that have balances
  const chainsWithBalances = useMemo(() => {
    if (!balances?.token?.perChain) return chains ?? [];
    return (chains ?? []).filter((chain) => {
      const chainBalance = balances.token.perChain.find(
        (c) => c.chainId === chain.chainId
      );
      return chainBalance && chainBalance.balance > 0;
    });
  }, [chains, balances]);

  // Amount validation based on limits (use parseCryptoAmountString so "100,000" → 100000)
  const enteredAmount = watchedCryptoAmount ? parseCryptoAmountString(watchedCryptoAmount) : 0;
  const isRedemptionTooLow = enteredAmount > 0 && enteredAmount < minimumRedemption;
  // Only treat as "too high" when we have a positive max; avoid blocking when max is 0
  const isRedemptionTooHigh = maxRedemptionAmount > 0 && enteredAmount > maxRedemptionAmount;
  const exceedsSingleRedemptionLimit = enteredAmount > singleRedemptionLimit;

  // Clear stale cryptoAmount error when amount is valid so Next can enable
  useEffect(() => {
    if (currentStep !== 2 || !form.formState.errors.cryptoAmount || enteredAmount <= 0) return;
    const withinMax = maxRedemptionAmount <= 0 || enteredAmount <= maxRedemptionAmount;
    if (enteredAmount >= minimumRedemption && withinMax) {
      form.clearErrors("cryptoAmount");
    }
  }, [currentStep, enteredAmount, minimumRedemption, maxRedemptionAmount, form.formState.errors.cryptoAmount, form]);

  const validateStep = async (step: number): Promise<boolean> => {
    switch (step) {
      case 1:
        return await form.trigger("chainId");
      case 2: {
        // Validate amount against tier limits (skip max check when max is 0 so we never block)
        const raw = watchedCryptoAmount || "0";
        const amount = parseCryptoAmountString(raw);
        redeemLog("validateStep(2) amount", {
          raw,
          parsed: amount,
          maxRedemptionAmount,
          availableBalance,
          isValid: !isNaN(amount) && amount > 0 && (maxRedemptionAmount <= 0 || amount <= maxRedemptionAmount),
        });
        if (maxRedemptionAmount > 0 && amount > maxRedemptionAmount) {
          form.setError("cryptoAmount", {
            type: "manual",
            message: `Amount cannot exceed daily redemption limit of ${formatCurrency(maxRedemptionAmount, { currency: "sGHS" })}`,
          });
          return false;
        }
        return await form.trigger("cryptoAmount");
      }
      case 3:
        // Validate wallet belongs to selected chain
        if (watchedWalletId && watchedChainId) {
          const selectedWallet = wallets?.find((w) => w.id === watchedWalletId);
          if (selectedWallet && selectedWallet.preferredChainId !== watchedChainId) {
            form.setError("walletId", {
              type: "manual",
              message: "Selected wallet does not match the selected chain",
            });
            return false;
          }
        }
        return await form.trigger("walletId");
      case 4:
        return await form.trigger("fiatAccountId");
      case 5:
        return form.formState.isValid;
      default:
        return false;
    }
  };

  const isStepValid = useMemo(() => {
    switch (currentStep) {
      case 1:
        return form.formState.errors.chainId === undefined && watchedChainId !== "";
      case 2: {
        const amount = parseCryptoAmountString(watchedCryptoAmount);
        const amountOk = amount > 0 && !isRedemptionTooLow && !isRedemptionTooHigh;
        // When availableBalance is 0 (no chain selected, not loaded, or no balance), allow proceeding if amount is within min/max; backend will reject if insufficient
        const balanceOk = availableBalance <= 0 || amount <= availableBalance;
        return (
          form.formState.errors.cryptoAmount === undefined &&
          !!watchedCryptoAmount &&
          amountOk &&
          balanceOk
        );
      }
      case 3:
        return form.formState.errors.walletId === undefined && watchedWalletId !== "";
      case 4:
        return form.formState.errors.fiatAccountId === undefined && watchedFiatAccountId !== "";
      case 5:
        return form.formState.isValid;
      default:
        return false;
    }
  }, [currentStep, form.formState.errors, form.formState.isValid, watchedChainId, watchedCryptoAmount, watchedWalletId, watchedFiatAccountId, availableBalance, isRedemptionTooLow, isRedemptionTooHigh]);

  const nextStep = async (event?: MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    redeemLog("nextStep called", { currentStep, watchedCryptoAmount });
    const isValid = await validateStep(currentStep);
    if (!isValid) {
      redeemLog("nextStep validation failed", { currentStep });
      return;
    }

    // If moving from step 4 to step 5, fetch preview
    if (currentStep === 4 && watchedChainId && watchedCryptoAmount && watchedWalletId && watchedFiatAccountId) {
      const amount = parseCryptoAmountString(watchedCryptoAmount);
      redeemLog("initialize (step 4→5) payload", {
        raw: watchedCryptoAmount,
        parsedCryptoAmount: amount,
        chainId: watchedChainId,
        walletId: watchedWalletId,
        fiatAccountId: watchedFiatAccountId,
      });
      try {
        const preview = await initializeMutation.mutateAsync({
          chainId: watchedChainId,
          cryptoAmount: amount,
          walletId: watchedWalletId,
          fiatAccountId: watchedFiatAccountId,
        });
        redeemLog("initialize response", { previewCryptoAmount: preview?.preview?.cryptoAmount });
        setPreviewData(preview);
        setCurrentStep(currentStep + 1);
      } catch (error) {
        redeemLog("initialize error", { error: error instanceof Error ? error.message : String(error) });
        // Error is handled by mutation
      }
    } else if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = async (data: RedeemFormData) => {
    const amount = parseCryptoAmountString(data.cryptoAmount);
    confirmMutation.mutate({
      chainId: data.chainId,
      cryptoAmount: amount,
      walletId: data.walletId,
      fiatAccountId: data.fiatAccountId,
    });
  };

  const setQuickAmount = (percentage: number) => {
    const amount = (availableBalance * percentage).toFixed(2);
    redeemLog("setQuickAmount", {
      percentage,
      availableBalance,
      amountSet: amount,
    });
    form.setValue("cryptoAmount", amount);
    form.trigger("cryptoAmount");
  };

  // Get selected chain, wallet, and fiat account
  const selectedChain = chains?.find((c) => c.chainId === watchedChainId);
  const chainDisplayName = selectedChain ? `${selectedChain.name}${selectedChain.isTestnet ? ' (Testnet)' : ''}` : 'selected network';
  
  const showNoBalance = !isBootstrapping && chainsWithBalances.length === 0;

  // Render the form card content
  const renderFormCard = () => (
    <Card>
        <CardHeader className="text-center border-b pb-6">
          <CardTitle className="text-3xl font-bold">Redeem sGHS Tokens</CardTitle>
          <CardDescription className="text-base mt-2">
            Convert your sGHS tokens back to GHS fiat currency
          </CardDescription>
        </CardHeader>

        {/* Step Indicator */}
        <div className="px-6 pt-6 pb-4 border-b bg-muted/30">
          <div className="flex items-center justify-between gap-2 overflow-x-auto">
            {STEPS.map((step, index) => {
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              const IconComponent = step.icon;

              return (
                <div key={step.id} className="flex items-center flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (isCompleted || isActive) {
                        setCurrentStep(step.id);
                      }
                    }}
                    disabled={!isCompleted && !isActive}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all flex-1 min-w-0 ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : isCompleted
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                    } ${isCompleted || isActive ? "cursor-pointer hover:scale-105" : ""}`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="size-4 flex-shrink-0" />
                    ) : (
                      <IconComponent className="size-4 flex-shrink-0" />
                    )}
                    <div className="flex flex-col items-start min-w-0">
                      <span className="text-xs font-medium truncate w-full">{step.title}</span>
                      <span className="text-[10px] opacity-75 hidden sm:inline truncate w-full">
                        {step.description}
                      </span>
                    </div>
                  </button>
                  {index < STEPS.length - 1 && (
                    <ArrowRight className="size-4 mx-1 text-muted-foreground flex-shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Content */}
        <CardContent className={currentStep === 5 ? "p-6 pt-2" : "p-6"}>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Select Blockchain Network */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Select Blockchain Network</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Choose which chain to redeem from. Your balance on each chain is shown below.
                    </p>
                    <FormField
                      control={form.control}
                      name="chainId"
                      render={({ field }) => {
                        const scrollContainerRef = useRef<HTMLDivElement>(null);
                        const [showLeftArrow, setShowLeftArrow] = useState(false);
                        const [showRightArrow, setShowRightArrow] = useState(false);

                        const checkScrollButtons = () => {
                          if (!scrollContainerRef.current) return;
                          const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
                          setShowLeftArrow(scrollLeft > 0);
                          setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
                        };

                        useEffect(() => {
                          checkScrollButtons();
                          const container = scrollContainerRef.current;
                          if (container) {
                            container.addEventListener("scroll", checkScrollButtons);
                            window.addEventListener("resize", checkScrollButtons);
                            return () => {
                              container.removeEventListener("scroll", checkScrollButtons);
                              window.removeEventListener("resize", checkScrollButtons);
                            };
                          }
                        }, [chainsWithBalances]);

                        const scroll = (direction: "left" | "right") => {
                          if (!scrollContainerRef.current) return;
                          const container = scrollContainerRef.current;
                          const scrollAmount = container.clientWidth;
                          container.scrollBy({
                            left: direction === "left" ? -scrollAmount : scrollAmount,
                            behavior: "smooth",
                          });
                        };

                        return (
                          <FormItem>
                            <FormLabel>Blockchain Network</FormLabel>
                            <FormControl>
                              <div className="relative">
                                {/* Left Scroll Button */}
                                {showLeftArrow && (
                                  <button
                                    type="button"
                                    onClick={() => scroll("left")}
                                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm border rounded-full p-2 shadow-md hover:bg-background transition-colors"
                                    aria-label="Scroll left"
                                  >
                                    <ChevronLeft className="size-5" />
                                  </button>
                                )}

                                {/* Scrollable Container */}
                                <div
                                  ref={scrollContainerRef}
                                  className="flex gap-4 overflow-x-auto scroll-smooth pb-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                                >
                                  {chainsWithBalances.map((chain) => {
                                    const chainBalance = balances?.token?.perChain?.find(
                                      (c) => c.chainId === chain.chainId
                                    );
                                    const balance = chainBalance?.balance ?? 0;
                                    const isSelected = field.value === chain.chainId;
                                    const chainIdFormatted = chain.chainId.padStart(16, "•").match(/.{1,4}/g)?.join(" ") || chain.chainId;

                                    return (
                                      <button
                                        key={chain.chainId}
                                        type="button"
                                        onClick={() => {
                                          field.onChange(chain.chainId);
                                          form.setValue("walletId", ""); // Reset wallet when chain changes
                                        }}
                                        className={`relative overflow-hidden rounded-xl border-2 transition-all flex-shrink-0 w-full md:w-[calc(50%-0.5rem)] ${
                                          isSelected
                                            ? "border-primary shadow-md"
                                            : "border-border hover:border-primary/50"
                                        }`}
                                      >
                                        <div className={`relative flex aspect-[8/5] w-full flex-col justify-between overflow-hidden rounded-xl p-6 ${
                                          isSelected ? "bg-primary" : "bg-muted"
                                        }`}>
                                          <div className="flex items-start justify-between">
                                            <Network className={`size-5 sm:size-8 ${
                                              isSelected ? "text-primary-foreground" : "text-muted-foreground"
                                            }`} />
                                            <div className="flex flex-col items-end gap-1">
                                              {isSelected && (
                                                <CheckCircle2 className="size-5 text-primary-foreground" />
                                              )}
                                              <div className="text-right">
                                                <p className={`text-[10px] uppercase tracking-wider ${
                                                  isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                                                }`}>
                                                  Available Balance
                                                </p>
                                                <p className={`font-bold text-sm sm:text-base ${
                                                  isSelected ? "text-primary-foreground" : "text-foreground"
                                                }`}>
                                                  {formatCurrency(balance, { currency: "sGHS", noDecimals: true })}
                                                </p>
                                              </div>
                                            </div>
                                          </div>

                                          <div className="space-y-1">
                                            <p className={`font-mono text-sm tracking-[0.15em] sm:text-lg ${
                                              isSelected ? "text-primary-foreground/90" : "text-foreground/70"
                                            }`}>
                                              {chainIdFormatted}
                                            </p>
                                          </div>

                                          <div className="flex items-end justify-between">
                                            <div>
                                              <p className={`font-medium font-mono text-sm uppercase tracking-wide ${
                                                isSelected ? "text-primary-foreground" : "text-foreground"
                                              }`}>
                                                {chain.name}
                                              </p>
                                            </div>
                                            <div className="text-right">
                                              <p className={`font-medium font-mono text-sm uppercase tracking-wide ${
                                                isSelected ? "text-primary-foreground" : "text-foreground"
                                              }`}>
                                                {chain.isTestnet ? "Testnet" : "Mainnet"}
                                              </p>
                                            </div>
                                          </div>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Right Scroll Button */}
                                {showRightArrow && (
                                  <button
                                    type="button"
                                    onClick={() => scroll("right")}
                                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm border rounded-full p-2 shadow-md hover:bg-background transition-colors"
                                    aria-label="Scroll right"
                                  >
                                    <ChevronRight className="size-5" />
                                  </button>
                                )}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Enter Amount to Redeem */}
              {currentStep === 2 && watchedChainId && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Enter Amount to Redeem</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Redeem from {chainDisplayName} network
                    </p>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Left Column */}
                      <div className="space-y-4">
                        <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4">
                          <p className="text-sm font-medium text-muted-foreground mb-2">
                            Your Redemption Limits (Tier-Based)
                          </p>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Min per transaction</span>
                              <span className="text-sm font-medium">{minimumRedemption.toLocaleString()} sGHS</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Max per transaction</span>
                              <span className="text-sm font-medium">{singleRedemptionLimit.toLocaleString()} sGHS</span>
                            </div>
                            {selectedChainLimit && (
                              <>
                                <div className="flex justify-between">
                                  <span className="text-sm text-muted-foreground">Minted on {selectedChainLimit.chainName}</span>
                                  <span className="text-sm font-medium">{selectedChainLimit.minted.toLocaleString()} sGHS</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-sm text-muted-foreground">Redeemed on {selectedChainLimit.chainName}</span>
                                  <span className="text-sm font-medium">{selectedChainLimit.redeemed.toLocaleString()} sGHS</span>
                                </div>
                                <div className="flex justify-between border-t pt-2 mt-2">
                                  <span className="text-sm font-medium">Available on {selectedChainLimit.chainName}</span>
                                  <span className="text-sm font-bold text-primary">{selectedChainLimit.available.toLocaleString()} sGHS</span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <FormField
                          control={form.control}
                          name="cryptoAmount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Amount to Redeem</FormLabel>
                              <FormControl>
                                <div className="space-y-3">
                                  <div className="relative">
                                    <Input
                                      type="text"
                                      inputMode="decimal"
                                      autoComplete="off"
                                      placeholder="0.00"
                                      {...field}
                                      value={field.value ?? ""}
                                      onBlur={() => {
                                        field.onBlur();
                                        const raw = field.value ?? "";
                                        if (raw) {
                                          redeemLog("amount input blur", {
                                            raw,
                                            parsed: parseCryptoAmountString(raw),
                                          });
                                        }
                                      }}
                                      onChange={(e) => {
                                        const raw = e.target.value;
                                        // Allow digits, one decimal point, and commas/spaces for formatting
                                        if (raw !== "" && !/^[\d.,\s]*$/.test(raw)) return;
                                        field.onChange(raw);
                                        form.trigger("cryptoAmount");
                                      }}
                                      className="text-lg pr-20"
                                    />
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                                      <span className="text-muted-foreground font-medium">sGHS</span>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          const amount = maxRedemptionAmount.toString();
                                          redeemLog("Max button clicked", {
                                            maxRedemptionAmount,
                                            amountSet: amount,
                                          });
                                          form.setValue("cryptoAmount", amount);
                                          form.trigger("cryptoAmount");
                                        }}
                                        className="h-6 px-2 text-xs"
                                      >
                                        Max
                                      </Button>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    {[0.25, 0.5, 0.75, 1].map((percentage) => (
                                      <Button
                                        key={percentage}
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setQuickAmount(percentage)}
                                        className="flex-1"
                                      >
                                        {percentage === 1 ? "Max" : `${percentage * 100}%`}
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              </FormControl>
                              {watchedCryptoAmount && (
                                <div className="space-y-1 mt-1">
                                  {(isRedemptionTooLow || isRedemptionTooHigh) && (
                                    <p className="text-sm text-destructive">
                                      {isRedemptionTooLow && `Minimum: ${minimumRedemption.toLocaleString()} sGHS`}
                                      {isRedemptionTooLow && isRedemptionTooHigh && " • "}
                                      {isRedemptionTooHigh && maxRedemptionAmount > 0 && `Maximum: ${maxRedemptionAmount.toLocaleString()} sGHS`}
                                    </p>
                                  )}
                                  {exceedsSingleRedemptionLimit && !isRedemptionTooHigh && (
                                    <p className="text-sm text-amber-600">
                                      Warning: Max per transaction is {singleRedemptionLimit.toLocaleString()} sGHS. Amount above this will be rejected.
                                    </p>
                                  )}
                                </div>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Right Column: Info Card */}
                      <div className="flex items-start">
                        <Card className="w-full">
                          <CardContent className="space-y-4">
                            {watchedCryptoAmount && parseCryptoAmountString(watchedCryptoAmount) > 0 ? (
                              <>
                                <div className="space-y-3">
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Amount to Redeem</span>
                                    <span className="text-sm font-medium">
                                      {formatCurrency(parseCryptoAmountString(watchedCryptoAmount), { currency: "sGHS" })}
                                    </span>
                                  </div>
                                  <Separator />
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Processing Fee (1.0%)</span>
                                    <span className="text-sm font-medium text-destructive">
                                      -{formatCurrency(parseCryptoAmountString(watchedCryptoAmount) * 0.01, { currency: "GHS" })}
                                    </span>
                                  </div>
                                  <Separator />
                                  <div className="flex justify-between pt-2">
                                    <span className="text-sm font-semibold">You'll Receive</span>
                                    <span className="text-lg font-bold">
                                      {formatCurrency(parseCryptoAmountString(watchedCryptoAmount) * 0.99, { currency: "GHS" })}
                                    </span>
                                  </div>
                                </div>
                                <Separator />
                              </>
                            ) : null}
                            <div className="space-y-3">
                              <div>
                                <p className="text-sm font-semibold mb-2">1:1 Conversion</p>
                                <p className="text-xs text-muted-foreground">
                                  Your sGHS tokens will be converted to GHS at a 1:1 ratio. A 1% processing fee applies to all redemptions.
                                </p>
                              </div>
                              <div className="pt-2">
                                <p className="text-xs font-medium text-muted-foreground">Redemption Limits</p>
                                <p className="text-xs text-muted-foreground">
                                  Min: {minimumRedemption.toLocaleString()} sGHS • Max: {singleRedemptionLimit.toLocaleString()} sGHS per tx (Daily: {maxRedemptionAmount.toLocaleString()} sGHS available)
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Select Wallet */}
              {/* {currentStep === 3 && watchedChainId && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Select Wallet</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Choose which wallet to send sGHS from on {chainDisplayName}
                    </p>
                    {filteredWallets.length === 0 ? (
                      <Card>
                        <CardContent className="text-center py-12">
                          <WalletIcon className="size-16 mx-auto mb-4 text-muted-foreground" />
                          <h3 className="text-lg font-semibold mb-2">No Wallet Linked</h3>
                          <p className="text-muted-foreground mb-6">
                            You need to link a wallet on {chainDisplayName} to redeem tokens.
                          </p>
                          <Button asChild>
                            <Link href="/platform/account/wallets">
                              Link Wallet
                              <ExternalLink className="ml-2 size-4" />
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <FormField
                        control={form.control}
                        name="walletId"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <div className="relative">
                                {canScrollWalletLeft && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm"
                                    onClick={() => scroll(walletScrollRef, "left")}
                                  >
                                    <ChevronLeft className="size-4" />
                                  </Button>
                                )}
                                <div
                                  ref={walletScrollRef}
                                  className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-x-auto scrollbar-hide pb-2"
                                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                                >
                                  {filteredWallets.map((wallet) => {
                                    const isSelected = field.value === wallet.id;
                                    const address = wallet.address;
                                    const last4 = address.slice(-4);
                                    const masked = `•••• •••• •••• ${last4}`;

                                    return (
                                      <button
                                        key={wallet.id}
                                        type="button"
                                        onClick={() => field.onChange(wallet.id)}
                                        className={`relative flex aspect-[8/5] w-full flex-col justify-between overflow-hidden rounded-xl p-6 transition-all ${
                                          isSelected
                                            ? "bg-primary text-primary-foreground border-2 border-primary shadow-lg scale-105"
                                            : "bg-muted border-2 border-transparent hover:border-primary/50"
                                        }`}
                                      >
                                        {isSelected && (
                                          <CheckCircle2 className="absolute top-2 right-2 size-5" />
                                        )}
                                        <div className="flex-1">
                                          <p className="text-xs opacity-75 uppercase tracking-wider mb-2">
                                            {wallet.label || "Wallet"}
                                          </p>
                                          <p className="text-lg font-mono font-bold mb-1">{masked}</p>
                                          <p className="text-xs opacity-75">Chain: {wallet.preferredChainId}</p>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                                {canScrollWalletRight && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm"
                                    onClick={() => scroll(walletScrollRef, "right")}
                                  >
                                    <ChevronRight className="size-4" />
                                  </Button>
                                )}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </div>
              )} */}

              {/* Step 3: Select Wallet */}
              {currentStep === 3 && watchedChainId && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Select Wallet</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Choose which wallet to send sGHS from on {chainDisplayName}
                    </p>

                    {filteredWallets.length === 0 ? (
                      <Card>
                        <CardContent className="text-center py-12">
                          <WalletIcon className="size-16 mx-auto mb-4 text-muted-foreground" />
                          <h3 className="text-lg font-semibold mb-2">No Wallet Linked</h3>
                          <p className="text-muted-foreground mb-6">
                            You need to link a wallet on {chainDisplayName} to redeem tokens.
                          </p>
                          <Button asChild>
                            <Link href="/platform/account/wallets">
                              Link Wallet
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <FormField
                        control={form.control}
                        name="walletId"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <ScrollableWalletSelector
                                wallets={filteredWallets}
                                value={field.value}
                                onChange={field.onChange}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Step 4: Select Fiat Account */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Select Fiat Account</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Choose where to receive your GHS
                    </p>
                    <FormField
                      control={form.control}
                      name="fiatAccountId"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <ScrollableFiatAccountSelector
                              accounts={fiatAccounts || []}
                              value={field.value}
                              onChange={field.onChange}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Step 5: Review & Confirm */}
              {currentStep === 5 && previewData && (
                <div className="space-y-6">
                  <div className="text-center mb-4">
                    <p className="text-muted-foreground">
                      Review your redemption details. After confirming, you&apos;ll receive a unique burn address to send your sGHS tokens.
                    </p>
                  </div>
                  
                  {/* Redemption Details Card */}
                  <Card className="border-2 border-primary/50 bg-primary/5">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Coins className="size-5 text-primary" />
                        Redemption Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Left Column: Details */}
                        <div className="space-y-4">
                          <div className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">From Network</span>
                              <span className="text-sm font-medium">{previewData.details?.chain?.name || selectedChain?.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">From Wallet</span>
                              <span className="text-sm font-mono truncate max-w-[200px]">
                                {previewData.details?.fromWallet?.address?.slice(0, 6)}...{previewData.details?.fromWallet?.address?.slice(-4)}
                              </span>
                            </div>
                            <Separator />
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">To Account</span>
                              <span className="text-sm font-medium">
                                {previewData.details?.toAccount?.provider}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Account Number</span>
                              <span className="text-sm font-mono">
                                {previewData.details?.toAccount?.accountNumber}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Account Name</span>
                              <span className="text-sm">
                                {previewData.details?.toAccount?.accountName}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Amount */}
                        <Card className="bg-background">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base">Amount</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Redeeming</span>
                              <span className="text-sm font-semibold">
                                {formatCurrency(previewData.preview.cryptoAmount, { currency: "sGHS" })}
                              </span>
                            </div>
                            <Separator />
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">You&apos;ll Receive</span>
                              <span className="text-lg font-bold text-primary">
                                {formatCurrency(previewData.preview.fiatAmount, { currency: "GHS" })}
                              </span>
                            </div>
                            <Separator />
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Processing Fee (1%)</span>
                              <span className="text-sm font-medium text-destructive">
                                -{formatCurrency(previewData.preview.processingFee, { currency: "GHS" })}
                              </span>
                            </div>
                            <Separator />
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Exchange Rate</span>
                              <span className="text-sm font-medium">
                                1 sGHS = 1 GHS
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Timeline Info */}
                  <Card className="border-2 border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center">
                          <span className="text-white font-bold text-sm">!</span>
                        </div>
                        <div className="flex-1">
                          <p className="text-base font-semibold text-amber-900 dark:text-amber-100 mb-3">What happens next?</p>
                          <ol className="space-y-2.5 text-sm text-amber-800 dark:text-amber-200">
                            <li className="flex items-start gap-2">
                              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center font-medium">1</span>
                              <span>Click <strong>&quot;Confirm Redeem&quot;</strong> to get your unique burn address</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center font-medium">2</span>
                              <span>Send your sGHS tokens to that address</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center font-medium">3</span>
                              <span>We&apos;ll process your redemption within 1-24 hours</span>
                            </li>
                          </ol>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevStep}
                  disabled={currentStep === 1 || confirmMutation.isPending}
                >
                  <ArrowLeft className="mr-2 size-4" />
                  Back
                </Button>
                
                {currentStep === 5 && (
                  <h3 className="text-lg font-semibold">Review & Confirm</h3>
                )}

                {currentStep < STEPS.length ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    disabled={!isStepValid || initializeMutation.isPending}
                  >
                    {initializeMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Reviewing...
                      </>
                    ) : (
                      <>
                        Continue
                        <ArrowRight className="ml-2 size-4" />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={!isStepValid || confirmMutation.isPending || confirmMutation.isSuccess}
                  >
                    {confirmMutation.isPending || confirmMutation.isSuccess ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        {confirmMutation.isSuccess ? "Redirecting..." : "Processing..."}
                      </>
                    ) : (
                      <>
                        Confirm & Burn
                        <CheckCircle2 className="ml-2 size-4" />
                      </>
                    )}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
    </Card>
  );

  return (
    <div className="w-full max-w-7xl mx-auto">
      {isBootstrapping && (
        <div className="w-full max-w-4xl mx-auto">
          <Card>
            <CardHeader className="text-center border-b pb-6">
              <CardTitle className="text-3xl font-bold">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  Loading redeem form
                </span>
              </CardTitle>
              <CardDescription className="text-base mt-2">
                Fetching balances, chains, wallets, and accounts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Separator />
              <div className="grid gap-3 md:grid-cols-2">
                <div className="h-10 rounded-md bg-muted/40" />
                <div className="h-10 rounded-md bg-muted/40" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {showNoBalance && (
        <div className="w-full max-w-4xl mx-auto">
          <Card>
            <CardContent className="text-center py-12">
              <Coins className="size-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Token Balance Available</h3>
              <p className="text-muted-foreground mb-6">
                You need sGHS tokens on a blockchain network to redeem. Mint some tokens first.
              </p>
              <Button asChild>
                <Link href="/platform/mint">
                  Mint sGHS Tokens
                  <ExternalLink className="ml-2 size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div className={isBootstrapping || showNoBalance ? "hidden" : ""}>
        {/* Flow Indicator for Review Step */}
        {currentStep === 5 && previewData ? (
          <div className="flex items-center justify-between gap-10">
            {/* Left: From Wallet */}
            <div className="flex flex-col items-center gap-3 flex-1 max-w-[200px] animate-in fade-in slide-in-from-left-4 duration-500">
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-muted-foreground">From Wallet</p>
                <p className="text-xs font-mono text-foreground break-all">
                  {previewData.details.fromWallet.address}
                </p>
                {previewData.details.fromWallet.label && (
                  <p className="text-xs text-muted-foreground">{previewData.details.fromWallet.label}</p>
                )}
              </div>
              <ArrowRight className="size-8 text-primary flex-shrink-0 animate-in fade-in zoom-in-95 duration-700 delay-300" />
            </div>

            {/* Center: Form Card - Same width as steps 1-4 */}
            <div className="w-full max-w-3xl mx-auto">
              {renderFormCard()}
            </div>

            {/* Right: Receiving Account */}
            <div className="flex flex-col items-center gap-3 flex-1 max-w-[200px] animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-muted-foreground">Base Account</p>
                <p className="text-xs font-semibold text-foreground">
                  {previewData.details.toAccount.accountName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {previewData.details.toAccount.type} • {previewData.details.toAccount.provider}
                </p>
                {previewData.details.toAccount.accountNumber && (
                  <p className="text-xs font-mono text-muted-foreground">
                    {previewData.details.toAccount.accountNumber}
                  </p>
                )}
              </div>
              <ArrowRight className="size-8 text-primary flex-shrink-0 animate-in fade-in slide-in-from-right-4 duration-700 delay-300" />
            </div>
          </div>
        ) : (
          <div className="w-full max-w-3xl mx-auto">
            {renderFormCard()}
          </div>
        )}
      </div>
    </div>
  );
}
