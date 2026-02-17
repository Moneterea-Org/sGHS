"use client";

import { useState, useMemo, useRef, useEffect, type MouseEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowRight, ArrowLeft, Wallet as WalletIcon, Network, CheckCircle2, Loader2, ChevronLeft, ChevronRight, Banknote, Building2, Smartphone, Copy, Plus } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useBalances } from "@/hooks/use-balances";
import { useActiveChains } from "@/hooks/use-active-chains";
import { useWallets } from "@/hooks/use-wallets";
import { useDefaultFiatAccount } from "@/hooks/use-fiat-accounts";
import { useInitiateDeposit } from "@/hooks/use-initiate-deposit";
import { useMint } from "@/hooks/use-mint";
import { usePaymentAccounts } from "@/hooks/use-payment-accounts";
import { AddWalletDialog } from "@/app/(main)/platform/account/wallets/_components/add-wallet-dialog";
import { AddBankAccountDialog } from "@/app/(main)/platform/deposit/bank/_components/add-bank-account-dialog";
import { AddMobileMoneyAccountDialog } from "@/app/(main)/platform/deposit/mobile-money/_components/add-mobile-money-account-dialog";
import { formatCurrency } from "@/lib/utils";
import { generateIdempotencyKey } from "@/lib/utils/idempotency";
import { balancesQueryKeys } from "@/hooks/use-balances";
import { usePendingDeposits, pendingDepositsQueryKeys } from "@/hooks/use-pending-deposits";
import { createMintFormSchema, depositStepSchema, type MintFormData, type DepositChannel } from "./schema";
import { SelectPendingDepositDialog } from "./select-pending-deposit-dialog";
import { ScrollableWalletSelector } from "@/components/ui/scroll-selector";
import type { BalancesResponse } from "@/lib/api/balances";
import type { Chain } from "@/lib/api/wallets";
import type { Wallet } from "@/lib/api/wallets";
import type { FiatAccount } from "@/lib/api/fiat-accounts";
import type { Deposit } from "@/lib/api/deposits";

/** Chain-specific brand colors. Selected and unselected both use the chain’s real look; selected adds ring/shadow. */
function getChainTheme(chainId: string): {
  selected: { bg: string; border: string; text: string; textMuted: string };
  unselected: { bg: string; border: string; text: string; textMuted: string };
} {
  const themes: Record<
    string,
    { selected: { bg: string; border: string; text: string; textMuted: string }; unselected: { bg: string; border: string; text: string; textMuted: string } }
  > = {
    // Arbitrum One & Sepolia – Navy #05163D, Primary Blue #016BE5, Teal #10E1FF
    "42161": {
      selected: {
        bg: "linear-gradient(135deg, #016BE5 0%, #05163D 50%, #10E1FF 100%)",
        border: "#016BE5",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
      unselected: {
        bg: "linear-gradient(135deg, #016BE5 0%, #05163D 50%, #10E1FF 100%)",
        border: "#05163D",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
    },
    "421614": {
      selected: {
        bg: "linear-gradient(135deg, #016BE5 0%, #05163D 50%, #10E1FF 100%)",
        border: "#016BE5",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
      unselected: {
        bg: "linear-gradient(135deg, #016BE5 0%, #05163D 50%, #10E1FF 100%)",
        border: "#05163D",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
    },
    // Base Mainnet & Sepolia – same gradient for both states
    "8453": {
      selected: {
        bg: "linear-gradient(135deg, #0052FF 0%, #0041c4 50%, #002d8a 100%)",
        border: "#0052FF",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
      unselected: {
        bg: "linear-gradient(135deg, #0052FF 0%, #0041c4 50%, #002d8a 100%)",
        border: "#0041c4",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
    },
    "84532": {
      selected: {
        bg: "linear-gradient(135deg, #0052FF 0%, #0041c4 50%, #002d8a 100%)",
        border: "#0052FF",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
      unselected: {
        bg: "linear-gradient(135deg, #0052FF 0%, #0041c4 50%, #002d8a 100%)",
        border: "#0041c4",
        text: "#ffffff",
        textMuted: "rgba(255,255,255,0.9)",
      },
    },
  };
  const fallback = {
    selected: { bg: "hsl(var(--primary))", border: "hsl(var(--primary))", text: "hsl(var(--primary-foreground))", textMuted: "hsl(var(--primary-foreground) / 0.9)" },
    unselected: { bg: "hsl(var(--primary))", border: "hsl(var(--border))", text: "hsl(var(--primary-foreground))", textMuted: "hsl(var(--primary-foreground) / 0.9)" },
  };
  return themes[chainId] ?? fallback;
}

/** Logo path for chain card (public path). Null = use Network icon. */
function getChainLogo(chainId: string): string | null {
  if (chainId === "42161" || chainId === "421614") return "/chains/arbitrum.svg";
  if (chainId === "8453" || chainId === "84532") return "/chains/base.svg";
  return null;
}

const STEPS = [
  { id: 1, title: "Deposit", description: "Deposit fiat to your account", icon: Banknote },
  { id: 2, title: "Chain", description: "Select blockchain", icon: Network },
  { id: 3, title: "Wallet", description: "Choose wallet", icon: WalletIcon },
  { id: 4, title: "Review", description: "Confirm mint", icon: CheckCircle2 },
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
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const { data: balances, isLoading: balancesLoading } = useBalances(initialBalances, initialDataUpdatedAt);
  const { data: chains, isLoading: chainsLoading } = useActiveChains(initialChains);
  const { data: wallets, isLoading: walletsLoading, refetch: refetchWallets } = useWallets(initialWallets, initialDataUpdatedAt);
  const {
    data: defaultFiatAccountBank,
    isLoading: defaultFiatAccountBankLoading,
    refetch: refetchDefaultFiatAccountBank,
  } = useDefaultFiatAccount("BANK", undefined, initialDataUpdatedAt);
  const {
    data: defaultFiatAccountMomo,
    isLoading: defaultFiatAccountMomoLoading,
    refetch: refetchDefaultFiatAccountMomo,
  } = useDefaultFiatAccount("MOMO", undefined, initialDataUpdatedAt);
  const { data: paymentAccountsBank } = usePaymentAccounts("BANK_TRANSFER", undefined, initialDataUpdatedAt);
  const { data: paymentAccountsMomo } = usePaymentAccounts("MOBILE_MONEY", undefined, initialDataUpdatedAt);
  const mintMutation = useMint();
  const depositMutation = useInitiateDeposit({ redirectOnSuccess: false });
  const { data: pendingDeposits, isLoading: pendingDepositsLoading } = usePendingDeposits();
  const [addWalletDialogOpen, setAddWalletDialogOpen] = useState(false);
  const [addBankAccountDialogOpen, setAddBankAccountDialogOpen] = useState(false);
  const [addMobileMoneyAccountDialogOpen, setAddMobileMoneyAccountDialogOpen] = useState(false);
  const [showPendingDepositsDialog, setShowPendingDepositsDialog] = useState(false);
  const [selectedPendingDeposit, setSelectedPendingDeposit] = useState<Deposit | null>(null);
  const [hasCheckedPendingDeposits, setHasCheckedPendingDeposits] = useState(false);

  // Show pending deposits dialog on mount if there are pending deposits
  useEffect(() => {
    if (!pendingDepositsLoading && pendingDeposits && pendingDeposits.length > 0 && !hasCheckedPendingDeposits) {
      setShowPendingDepositsDialog(true);
      setHasCheckedPendingDeposits(true);
    }
  }, [pendingDeposits, pendingDepositsLoading, hasCheckedPendingDeposits]);

  const handleWalletAdded = () => {
    refetchWallets();
  };
  const handleBankAccountAdded = () => {
    refetchDefaultFiatAccountBank();
  };
  const handleMobileMoneyAccountAdded = () => {
    refetchDefaultFiatAccountMomo();
  };

  const handleSelectPendingDeposit = (deposit: Deposit) => {
    setSelectedPendingDeposit(deposit);
    const channel: DepositChannel = deposit.account.type;
    const amt = String(typeof deposit.amount === "string" ? parseFloat(deposit.amount) : deposit.amount);
    form.setValue("depositChannel", channel);
    form.setValue("depositAmount", amt);
    form.setValue("depositReference", deposit.reference);
    form.setValue("amount", amt);
    setShowPendingDepositsDialog(false);
  };

  const handleCreateNewDeposit = () => {
    setSelectedPendingDeposit(null);
    // Clear deposit fields
    form.setValue("depositAmount", "");
    form.setValue("depositReference", "");
    setShowPendingDepositsDialog(false);
  };

  const availableBalance = balances?.fiat?.available || 0;

  const form = useForm<MintFormData>({
    resolver: zodResolver(createMintFormSchema(availableBalance)),
    defaultValues: {
      depositChannel: "BANK",
      depositAmount: "",
      depositReference: "",
      amount: "",
      chainId: "",
      walletId: "",
    },
  });

  const watchedDepositChannel = form.watch("depositChannel");
  const watchedDepositAmount = form.watch("depositAmount");
  const watchedDepositReference = form.watch("depositReference");
  const watchedAmount = form.watch("amount");
  const watchedChainId = form.watch("chainId");
  const watchedWalletId = form.watch("walletId");

  const depositChannel: DepositChannel = watchedDepositChannel ?? "BANK";
  const platformAccountBank = paymentAccountsBank?.[0] ?? null;
  const platformAccountMomo = paymentAccountsMomo?.[0] ?? null;
  const resolvedFiatAccountBank = defaultFiatAccountBank ?? null;
  const resolvedFiatAccountMomo = defaultFiatAccountMomo ?? null;
  const hasVerifiedBank = resolvedFiatAccountBank?.isVerified === true;
  const hasVerifiedMomo = resolvedFiatAccountMomo?.isVerified === true;
  const platformAccount = depositChannel === "BANK" ? platformAccountBank : platformAccountMomo;
  const resolvedDefaultFiatAccount = depositChannel === "BANK" ? resolvedFiatAccountBank : resolvedFiatAccountMomo;
  const hasVerifiedDefaultFiatAccount = resolvedDefaultFiatAccount?.isVerified === true;

  const isBootstrapping =
    (balancesLoading && !balances) ||
    (chainsLoading && !chains) ||
    (walletsLoading && !wallets) ||
    (defaultFiatAccountBankLoading && defaultFiatAccountBank === undefined) ||
    (defaultFiatAccountMomoLoading && defaultFiatAccountMomo === undefined);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  // Mint amount = deposit amount (set when leaving step 1 or from selected pending deposit)
  const amount = useMemo(() => {
    const raw = watchedAmount || watchedDepositAmount || "0";
    const num = parseFloat(raw);
    return isNaN(num) ? 0 : num;
  }, [watchedAmount, watchedDepositAmount]);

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
        return await form.trigger("depositChannel");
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
      case 1: {
        const channelOk = form.formState.errors.depositChannel === undefined;
        if (selectedPendingDeposit) return channelOk;
        return (
          channelOk &&
          !!watchedDepositAmount?.trim() &&
          !!watchedDepositReference?.trim()
        );
      }
      case 2:
        return form.formState.errors.chainId === undefined && watchedChainId !== "";
      case 3:
        return form.formState.errors.walletId === undefined && watchedWalletId !== "";
      case 4:
        return form.formState.isValid;
      default:
        return false;
    }
  }, [
    currentStep,
    form.formState.errors,
    form.formState.isValid,
    watchedChainId,
    watchedWalletId,
    selectedPendingDeposit,
    watchedDepositAmount,
    watchedDepositReference,
  ]);

  const nextStep = async (e?: MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    e?.stopPropagation();

    if (currentStep === 1) {
      if (selectedPendingDeposit) {
        const amt = typeof selectedPendingDeposit.amount === "string" ? selectedPendingDeposit.amount : String(selectedPendingDeposit.amount);
        form.setValue("amount", amt);
        toast.info("Using existing pending deposit");
        setCurrentStep(2);
        return;
      }

      if (!watchedDepositAmount?.trim() || !watchedDepositReference?.trim()) {
        return;
      }

      const hasDepositDetails =
        hasVerifiedDefaultFiatAccount &&
        platformAccount &&
        resolvedDefaultFiatAccount &&
        watchedDepositAmount?.trim() &&
        watchedDepositReference?.trim();
      if (hasDepositDetails) {
        const schema = depositStepSchema(depositChannel);
        const result = schema.safeParse({
          depositAmount: watchedDepositAmount,
          depositReference: watchedDepositReference,
        });
        if (!result.success) {
          const first = result.error.flatten().fieldErrors;
          if (first.depositAmount?.[0]) form.setError("depositAmount", { message: first.depositAmount[0] });
          if (first.depositReference?.[0]) form.setError("depositReference", { message: first.depositReference[0] });
          return;
        }
        try {
          await depositMutation.mutateAsync({
            fiatAmount: parseFloat(watchedDepositAmount!),
            fiatAccountId: resolvedDefaultFiatAccount.id,
            paymentMethod: depositChannel === "BANK" ? "BANK_TRANSFER" : "MOBILE_MONEY",
            paymentAccountId: platformAccount.id,
            referenceNumber: watchedDepositReference?.trim() || undefined,
          });
          queryClient.invalidateQueries({ queryKey: balancesQueryKeys.all });
          queryClient.invalidateQueries({ queryKey: pendingDepositsQueryKeys.all });
          form.setValue("amount", watchedDepositAmount ?? "");
          setCurrentStep(2);
        } catch {
          // Error already handled by mutation
        }
        return;
      }
      // Skip deposit initiation; mint amount = entered deposit amount
      if (watchedDepositAmount?.trim()) {
        form.setValue("amount", watchedDepositAmount.trim());
      }
      setCurrentStep(2);
      return;
    }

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
      const goingToDepositStep = currentStep === 2;
      setCurrentStep(currentStep - 1);
      if (goingToDepositStep && pendingDeposits && pendingDeposits.length > 0) {
        setShowPendingDepositsDialog(true);
      }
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
        <CardContent className="p-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Deposit — channel selector + deposit form */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <FormField
                      control={form.control}
                      name="depositChannel"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <div className="grid grid-cols-2 gap-4">
                              <button
                                type="button"
                                onClick={() => !selectedPendingDeposit && field.onChange("BANK")}
                                disabled={!!selectedPendingDeposit}
                                className={`rounded-xl border-2 p-6 text-left transition-all ${
                                  field.value === "BANK"
                                    ? "border-primary bg-primary/10"
                                    : "border-border hover:border-primary/50"
                                } ${selectedPendingDeposit ? "opacity-60 cursor-not-allowed" : ""}`}
                              >
                                <p className="font-semibold">Bank Transfer</p>
                              </button>
                              <button
                                type="button"
                                onClick={() => !selectedPendingDeposit && field.onChange("MOMO")}
                                disabled={!!selectedPendingDeposit}
                                className={`rounded-xl border-2 p-6 text-left transition-all ${
                                  field.value === "MOMO"
                                    ? "border-primary bg-primary/10"
                                    : "border-border hover:border-primary/50"
                                } ${selectedPendingDeposit ? "opacity-60 cursor-not-allowed" : ""}`}
                              >
                                <p className="font-semibold">Mobile Money</p>
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Left: platform account or loading */}
                      <div className="space-y-4">
                        <Label className="text-sm font-medium">
                          {depositChannel === "BANK" ? "Platform Bank Account" : "Platform Mobile Money Account"}
                        </Label>
                        {depositChannel === "BANK" && !platformAccountBank ? (
                          <div className="rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground">
                            Loading bank account details…
                          </div>
                        ) : depositChannel === "MOMO" && !platformAccountMomo ? (
                          <div className="rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground">
                            Loading mobile money details…
                          </div>
                        ) : platformAccount ? (
                          <div className="rounded-lg border bg-muted/50 p-4">
                            <div className="space-y-4">
                              <div className="flex items-center gap-2">
                                {depositChannel === "BANK" ? (
                                  <Building2 className="size-5 text-muted-foreground" />
                                ) : (
                                  <Smartphone className="size-5 text-muted-foreground" />
                                )}
                                <div className="flex-1">
                                  <p className="text-sm font-medium">{platformAccount.provider}</p>
                                  <p className="text-xs text-muted-foreground">{platformAccount.accountName}</p>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  onClick={() => handleCopy(platformAccount.accountNumber)}
                                >
                                  <Copy className="size-4" />
                                </Button>
                              </div>
                              <Separator />
                              <div className="space-y-3">
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">
                                    {depositChannel === "BANK" ? "Account Number" : "Phone Number"}
                                  </span>
                                  <span className="font-mono font-medium">{platformAccount.accountNumber}</span>
                                </div>
                                {platformAccount.instructions && (
                                  <p className="text-xs text-muted-foreground">{platformAccount.instructions}</p>
                                )}
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Currency</span>
                                  <span className="font-medium">{platformAccount.currency}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4">
                          <p className="text-sm text-foreground">
                            {depositChannel === "BANK"
                              ? "Bank transfer mints: min GHS 100,000.00. Processing: 1–3 business days. Fee: Free."
                              : "Mobile money mints: min GHS 10.00. Processing: Instant. Fee: Free."}
                          </p>
                        </div>
                      </div>

                      {/* Right: add-account card or deposit form */}
                      {!hasVerifiedDefaultFiatAccount ? (
                        <Card className="border-dashed">
                          <CardContent className="flex flex-col items-center justify-center py-6 text-center">
                            {depositChannel === "BANK" ? (
                              <>
                                <Building2 className="mb-3 size-10 text-muted-foreground" />
                                <h3 className="mb-1.5 text-lg font-semibold">No Bank Account Added Yet</h3>
                                <p className="mb-4 max-w-sm text-sm text-muted-foreground">
                                  Add and verify a bank account to mint via bank transfer.
                                </p>
                                <Button
                                  type="button"
                                  onClick={() => setAddBankAccountDialogOpen(true)}
                                  className="gap-2"
                                >
                                  <Plus className="size-4" />
                                  Add Bank Account
                                </Button>
                              </>
                            ) : (
                              <>
                                <Smartphone className="mb-3 size-10 text-muted-foreground" />
                                <h3 className="mb-1.5 text-lg font-semibold">No Mobile Money Account Added Yet</h3>
                                <p className="mb-4 max-w-sm text-sm text-muted-foreground">
                                  Add and verify a mobile money account to mint.
                                </p>
                                <Button
                                  type="button"
                                  onClick={() => setAddMobileMoneyAccountDialogOpen(true)}
                                  className="gap-2"
                                >
                                  <Plus className="size-4" />
                                  Add Mobile Money Account
                                </Button>
                              </>
                            )}
                          </CardContent>
                        </Card>
                      ) : (
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="depositAmount"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Amount to Mint (GHS)</FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">GHS</span>
                                    <Input
                                      {...field}
                                      type="number"
                                      placeholder={depositChannel === "BANK" ? "100000.00" : "10.00"}
                                      className="pl-16"
                                      min={depositChannel === "BANK" ? 100000 : 10}
                                      step="0.01"
                                      disabled={!!selectedPendingDeposit}
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                           {pendingDeposits && pendingDeposits.length > 0 && (
                            <p className="text-sm text-muted-foreground">
                              <span>Continue from previous mint activity: </span>
                              <button
                                type="button"
                                onClick={() => setShowPendingDepositsDialog(true)}
                                className="font-semibold text-primary underline underline-offset-2 hover:no-underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded"
                              >
                                Continue
                              </button>
                            </p>
                          )}
                          <FormField
                            control={form.control}
                            name="depositReference"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Reference Number</FormLabel>
                                <FormControl>
                                  <div className="flex gap-2">
                                    <Input {...field} type="text" placeholder="Enter reference number" className="font-mono" disabled={!!selectedPendingDeposit} />
                                    <Button type="button" variant="outline" size="icon" onClick={() => handleCopy(field.value ?? "")} disabled={!!selectedPendingDeposit}>
                                      <Copy className="size-4" />
                                    </Button>
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                         
                          {selectedPendingDeposit ? (
                            <div className="rounded-lg border-2 border-primary bg-primary/5 p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-primary">Using Pending Deposit</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-auto py-1 px-2 text-xs"
                                  onClick={() => setShowPendingDepositsDialog(true)}
                                >
                                  Change
                                </Button>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Amount</span>
                                <span className="font-semibold">
                                  GHS {(typeof selectedPendingDeposit.amount === "string" ? parseFloat(selectedPendingDeposit.amount) : selectedPendingDeposit.amount).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Reference</span>
                                <span className="font-mono text-xs">{selectedPendingDeposit.reference}</span>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Total (GHS)</span>
                                  <span className="font-medium">
                                    {(
                                      (parseFloat(watchedDepositAmount || "0") || 0) +
                                      0
                                    ).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Fill amount and reference to deposit when you click Next, or leave empty to skip and use existing balance.
                              </p>
                            </>
                          )}
                        </div>
                      )}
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
                                    const theme = getChainTheme(chain.chainId);
                                    const chainLogo = getChainLogo(chain.chainId);
                                    const s = isSelected ? theme.selected : theme.unselected;
                                    return (
                                      <button
                                        key={chain.chainId}
                                        type="button"
                                        onClick={() => {
                                        field.onChange(chain.chainId);
                                        toast.success(`${chain.name} selected`);
                                      }}
                                        className={`relative overflow-hidden rounded-xl border-2 transition-all flex-shrink-0 w-full md:w-[calc(50%-0.5rem)] shadow-sm hover:shadow-md ${
                                          isSelected ? "ring-2 ring-white ring-offset-2 ring-offset-background shadow-lg" : ""
                                        }`}
                                        style={{ borderColor: s.border }}
                                      >
                                        <div
                                          className="relative flex aspect-[8/5] w-full flex-col justify-between overflow-hidden rounded-xl p-6"
                                          style={{ background: s.bg, color: s.text }}
                                        >
                                          <div className="flex items-start justify-between">
                                            {chainLogo ? (
                                              <img
                                                src={chainLogo}
                                                alt=""
                                                className={`object-contain object-left flex-shrink-0 ${
                                                  chain.chainId === "8453" || chain.chainId === "84532"
                                                    ? "h-5 w-auto sm:h-6 min-w-0 mt-1 ml-2 sm:mt-2 sm:ml-3"
                                                    : "h-14 w-auto sm:h-20 min-w-[12rem] sm:min-w-[18rem] -mt-4 -ml-4 sm:-mt-5 sm:-ml-5"
                                                }`}
                                              />
                                            ) : (
                                              <Network className="size-5 sm:size-8 opacity-90" style={{ color: s.text }} />
                                            )}
                                            {isSelected && (
                                              <div className="absolute top-2 right-2" style={{ color: s.text }}>
                                                <CheckCircle2 className="size-5" />
                                              </div>
                                            )}
                                          </div>

                                          <div className="space-y-1">
                                            <p className="font-mono text-sm tracking-[0.15em] sm:text-lg" style={{ color: s.textMuted }}>
                                              {chainIdFormatted}
                                            </p>
                                          </div>

                                          <div className="flex items-end justify-between">
                                            <div className="space-y-2">
                                              {/* <p className="font-medium font-mono text-sm uppercase tracking-wide" style={{ color: s.text }}>
                                                {chain.name}
                                              </p> */}
                                              <div className="flex gap-6">
                                                {chain.isTestnet && (
                                                  <div>
                                                    <p className="text-[10px] uppercase tracking-wider" style={{ color: s.textMuted }}>
                                                      Type
                                                    </p>
                                                    <p className="font-mono text-xs" style={{ color: s.textMuted }}>
                                                      Testnet
                                                    </p>
                                                  </div>
                                                )}
                                                {chain.shortName && (
                                                  <div>
                                                    <p className="text-[10px] uppercase tracking-wider" style={{ color: s.textMuted }}>
                                                      Network
                                                    </p>
                                                    <p className="font-mono text-xs" style={{ color: s.textMuted }}>
                                                      {chain.shortName}
                                                    </p>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                            <Network className="size-7 sm:size-10 opacity-70" style={{ color: s.textMuted }} />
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
                          <FormControl>
                            <ScrollableWalletSelector
                              wallets={activeWallets}
                              value={field.value}
                              onChange={field.onChange}
                              chainTheme={watchedChainId ? getChainTheme(watchedChainId) : null}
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
              <div className="flex items-center justify-between gap-4 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevStep}
                  disabled={currentStep === 1 || mintMutation.isPending || depositMutation.isPending}
                  className="shrink-0"
                >
                  <ArrowLeft className="mr-2 size-4" />
                  Previous
                </Button>
                <div className="flex-1 min-w-0 flex items-center justify-center">
                  {currentStep === 1 ? (
                    <h3 className="text-lg font-semibold text-center">Choose deposit channel</h3>
                  ) : null}
                </div>
                {currentStep < STEPS.length ? (
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      nextStep(e);
                    }}
                    disabled={mintMutation.isPending || depositMutation.isPending || !isStepValid}
                    className="shrink-0"
                  >
                    {currentStep === 1 && depositMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Initiating...
                      </>
                    ) : (
                      <>
                        Next
                        <ArrowRight className="ml-2 size-4" />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={mintMutation.isPending || mintMutation.isSuccess}
                    className="shrink-0"
                  >
                    {mintMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        Confirm Mint Request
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

      <AddWalletDialog
        open={addWalletDialogOpen}
        onOpenChange={setAddWalletDialogOpen}
        onSuccess={handleWalletAdded}
      />
      <AddBankAccountDialog
        open={addBankAccountDialogOpen}
        onOpenChange={setAddBankAccountDialogOpen}
        onSuccess={handleBankAccountAdded}
      />
      <AddMobileMoneyAccountDialog
        open={addMobileMoneyAccountDialogOpen}
        onOpenChange={setAddMobileMoneyAccountDialogOpen}
        onSuccess={handleMobileMoneyAccountAdded}
      />
      {pendingDeposits && pendingDeposits.length > 0 && (
        <SelectPendingDepositDialog
          open={showPendingDepositsDialog}
          onOpenChange={setShowPendingDepositsDialog}
          pendingDeposits={pendingDeposits}
          onSelectDeposit={handleSelectPendingDeposit}
          onCreateNew={handleCreateNewDeposit}
        />
      )}
    </div>
  );
}
