"use client";

import { useState, useMemo, useRef, useEffect, type MouseEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowRight, ArrowLeft, Wallet as WalletIcon, Network, Coins, CheckCircle2, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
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
import { useDefaultFiatAccount } from "@/hooks/use-fiat-accounts";
import { useMint } from "@/hooks/use-mint";
import { AddWalletDialog } from "@/app/(main)/platform/account/wallets/_components/add-wallet-dialog";
import { formatCurrency } from "@/lib/utils";
import { generateIdempotencyKey } from "@/lib/utils/idempotency";
import { createMintFormSchema, type MintFormData } from "./schema";
import { ScrollableWalletSelector } from "@/components/ui/scroll-selector";
import type { BalancesResponse } from "@/lib/api/balances";
import type { Chain } from "@/lib/api/wallets";
import type { Wallet } from "@/lib/api/wallets";
import type { FiatAccount } from "@/lib/api/fiat-accounts";

const STEPS = [
  {
    id: 1,
    title: "Amount",
    description: "Enter mint amount",
    icon: Coins,
  },
  {
    id: 2,
    title: "Chain",
    description: "Select blockchain",
    icon: Network,
  },
  {
    id: 3,
    title: "Wallet",
    description: "Choose wallet",
    icon: WalletIcon,
  },
  {
    id: 4,
    title: "Review",
    description: "Confirm mint",
    icon: CheckCircle2,
  },
];

interface MintFormClientProps {
  initialBalances?: BalancesResponse | null;
  initialChains?: Chain[];
  initialWallets?: Wallet[];
  defaultFiatAccount?: FiatAccount | null;
  initialDataUpdatedAt?: number;
}

export function MintFormClient({
  initialBalances,
  initialChains,
  initialWallets,
  defaultFiatAccount,
  initialDataUpdatedAt,
}: MintFormClientProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const { data: balances, isLoading: balancesLoading } = useBalances(initialBalances, initialDataUpdatedAt);
  const { data: chains, isLoading: chainsLoading } = useActiveChains(initialChains);
  const { data: wallets, isLoading: walletsLoading, refetch: refetchWallets } = useWallets(initialWallets, initialDataUpdatedAt);
  const {
    data: defaultFiatAccountData,
    isLoading: defaultFiatAccountLoading,
  } = useDefaultFiatAccount("BANK", defaultFiatAccount, initialDataUpdatedAt);
  const mintMutation = useMint();
  const [addWalletDialogOpen, setAddWalletDialogOpen] = useState(false);

  const handleWalletAdded = () => {
    // Refetch wallets when a wallet is added/verified
    refetchWallets();
  };

  const resolvedDefaultFiatAccount = defaultFiatAccountData ?? defaultFiatAccount ?? null;

  const isBootstrapping =
    (balancesLoading && !balances) ||
    (chainsLoading && !chains) ||
    (walletsLoading && !wallets) ||
    (defaultFiatAccountLoading && defaultFiatAccount === undefined && defaultFiatAccountData === undefined);

  const availableBalance = balances?.fiat?.available || 0;

  const form = useForm<MintFormData>({
    resolver: zodResolver(createMintFormSchema(availableBalance)),
    defaultValues: {
      amount: "",
      chainId: "",
      walletId: "",
    },
  });

  const watchedAmount = form.watch("amount");
  const watchedChainId = form.watch("chainId");
  const watchedWalletId = form.watch("walletId");

  const amount = useMemo(() => {
    const num = parseFloat(watchedAmount || "0");
    return isNaN(num) ? 0 : num;
  }, [watchedAmount]);

  const selectedChain = useMemo(() => {
    return chains?.find((chain) => chain.chainId === watchedChainId);
  }, [chains, watchedChainId]);

  const selectedWallet = useMemo(() => {
    return wallets?.find((wallet) => wallet.id === watchedWalletId);
  }, [wallets, watchedWalletId]);

  const activeWallets = useMemo(() => {
    return wallets?.filter((wallet) => wallet.isActive && wallet.isVerified) || [];
  }, [wallets]);

  const validateStep = async (step: number): Promise<boolean> => {
    switch (step) {
      case 1:
        return await form.trigger("amount");
      case 2:
        return await form.trigger("chainId");
      case 3:
        return await form.trigger("walletId");
      case 4:
        return await form.trigger();
      default:
        return false;
    }
  };

  const isStepValid = useMemo(() => {
    switch (currentStep) {
      case 1:
        return form.formState.errors.amount === undefined && watchedAmount && parseFloat(watchedAmount) > 0;
      case 2:
        return form.formState.errors.chainId === undefined && watchedChainId !== "";
      case 3:
        return form.formState.errors.walletId === undefined && watchedWalletId !== "";
      case 4:
        return form.formState.isValid;
      default:
        return false;
    }
  }, [currentStep, form.formState.errors, form.formState.isValid, watchedAmount, watchedChainId, watchedWalletId]);

  const nextStep = async (e?: MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const isValid = await validateStep(currentStep);
    if (!isValid) {
      return;
    }
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = async (data: MintFormData) => {
    if (!resolvedDefaultFiatAccount) {
      toast.error("Please set a default fiat account");
      return;
    }

    // Generate unique idempotency key
    const idempotencyKey = generateIdempotencyKey("mint");

    const result = await mintMutation.mutateAsync({
      amount: data.amount,
      chainId: data.chainId,
      walletId: data.walletId,
      fiatAccountId: resolvedDefaultFiatAccount.id,
      idempotencyKey,
    });

    console.log("result", result);
  };

  const showNoWallet = !isBootstrapping && activeWallets.length === 0;

  return (
    <div className="w-full max-w-4xl mx-auto">
      {isBootstrapping && (
        <Card>
          <CardHeader className="text-center border-b pb-6">
            <CardTitle className="text-3xl font-bold">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
                Loading mint form
              </span>
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Fetching balances, chains, and wallets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Separator />
              <div className="grid gap-3 md:grid-cols-2">
                <div className="h-10 rounded-md bg-muted/40" />
                <div className="h-10 rounded-md bg-muted/40" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {showNoWallet && (
        <div className="w-full max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Mint sGHS Tokens</CardTitle>
              <CardDescription>
                Convert your GHS balance to sGHS tokens on the blockchain
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center py-12">
                <WalletIcon className="size-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No Wallet Linked</h3>
                <p className="text-muted-foreground mb-6">
                  To mint sGHS tokens, you need to link a blockchain wallet to your account.
                </p>
                <Button onClick={() => setAddWalletDialogOpen(true)}>
                  Link Wallet
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className={isBootstrapping || showNoWallet ? "hidden" : ""}>
        <Card>
        <CardHeader className="text-center border-b pb-6">
          <CardTitle className="text-3xl font-bold">Mint sGHS Tokens</CardTitle>
          <CardDescription className="text-base mt-2">
            Convert your GHS balance to sGHS tokens on the blockchain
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
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Amount */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Enter Amount</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Left Column: Available Balance & Amount Input */}
                      <div className="space-y-4">
                        <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4">
                          <p className="text-sm font-medium text-muted-foreground mb-2">
                            Available Balance
                          </p>
                          <p className="text-3xl font-bold">
                            {formatCurrency(availableBalance, { currency: "GHS" })}
                          </p>
                        </div>

                        <FormField
                          control={form.control}
                          name="amount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Amount to Mint</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    placeholder="0.00"
                                    step="0.01"
                                    min="0"
                                    max={availableBalance}
                                    {...field}
                                    className="text-lg pr-16"
                                  />
                                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                                    GHS
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Right Column: Conversion Info Card */}
                      <div className="flex items-start">
                        <Card className="w-full">
                          <CardHeader>
                            <CardTitle className="text-base">1:1 Conversion</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground">
                              Your GHS will be converted to sGHS tokens at a 1:1 ratio. The tokens
                              will be sent to your selected blockchain wallet address.
                            </p>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Chain */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Select Blockchain</h3>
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
                        }, [chains]);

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
                                  {chains?.map((chain) => {
                                    const isSelected = field.value === chain.chainId;
                                    const chainIdFormatted = chain.chainId.padStart(16, "•").match(/.{1,4}/g)?.join(" ") || chain.chainId;
                                    return (
                                      <button
                                        key={chain.chainId}
                                        type="button"
                                        onClick={() => field.onChange(chain.chainId)}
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
                                            {isSelected && (
                                              <div className="absolute top-2 right-2">
                                                <CheckCircle2 className="size-5 text-primary-foreground" />
                                              </div>
                                            )}
                                          </div>

                                          <div className="space-y-1">
                                            <p className={`font-mono text-sm tracking-[0.15em] sm:text-lg ${
                                              isSelected ? "text-primary-foreground/90" : "text-foreground/70"
                                            }`}>
                                              {chainIdFormatted}
                                            </p>
                                          </div>

                                          <div className="flex items-end justify-between">
                                            <div className="space-y-2">
                                              <p className={`font-medium font-mono text-sm uppercase tracking-wide ${
                                                isSelected ? "text-primary-foreground" : "text-foreground"
                                              }`}>
                                                {chain.name}
                                              </p>
                                              <div className="flex gap-6">
                                                {chain.isTestnet && (
                                                  <div>
                                                    <p className={`text-[10px] uppercase tracking-wider ${
                                                      isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                                                    }`}>
                                                      Type
                                                    </p>
                                                    <p className={`font-mono text-xs ${
                                                      isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                                                    }`}>
                                                      Testnet
                                                    </p>
                                                  </div>
                                                )}
                                                {chain.shortName && (
                                                  <div>
                                                    <p className={`text-[10px] uppercase tracking-wider ${
                                                      isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                                                    }`}>
                                                      Network
                                                    </p>
                                                    <p className={`font-mono text-xs ${
                                                      isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                                                    }`}>
                                                      {chain.shortName}
                                                    </p>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                            <Network className={`size-7 sm:size-10 ${
                                              isSelected ? "text-primary-foreground/80" : "text-muted-foreground/60"
                                            }`} />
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

              {/* Step 3: Wallet */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Select Wallet</h3>
                    <FormField
                      control={form.control}
                      name="walletId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Wallet Address</FormLabel>
                          <FormControl>
                            <ScrollableWalletSelector
                              wallets={activeWallets}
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

              {/* Step 4: Review */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Review & Confirm</h3>
                    <div className="space-y-4">
                      <div className="rounded-lg border p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Amount</span>
                          <span className="font-semibold">
                            {formatCurrency(amount, { currency: "GHS" })}
                          </span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Blockchain</span>
                          <span className="font-semibold">{selectedChain?.name || "N/A"}</span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Wallet</span>
                          <div className="text-right">
                            <p className="font-semibold">
                              {selectedWallet?.label || "Unnamed Wallet"}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {selectedWallet?.address || "N/A"}
                            </p>
                          </div>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Conversion Rate</span>
                          <span className="font-semibold">1:1 (GHS → sGHS)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevStep}
                  disabled={currentStep === 1 || mintMutation.isPending}
                >
                  <ArrowLeft className="mr-2 size-4" />
                  Previous
                </Button>
                {currentStep < STEPS.length ? (
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      nextStep(e);
                    }}
                    disabled={mintMutation.isPending || !isStepValid}
                  >
                    Next
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={mintMutation.isPending || mintMutation.isSuccess}
                  >
                    {mintMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        Confirm Mint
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
      </div>

      {/* Add Wallet Dialog */}
      <AddWalletDialog
        open={addWalletDialogOpen}
        onOpenChange={setAddWalletDialogOpen}
        onSuccess={handleWalletAdded}
      />
    </div>
  );
}
