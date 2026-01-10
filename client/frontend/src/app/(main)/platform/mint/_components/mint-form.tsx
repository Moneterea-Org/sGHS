"use client";

import React, { useState, useEffect } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Coins,
  ArrowRight,
  Wallet as WalletIcon,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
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
import { useBalances } from "@/hooks/use-balances";
import { formatCurrency } from "@/lib/utils";

import { mintFormSchema, mintAmountSchema, type MintFormData } from "./schema";
import { VerificationStep } from "./verification-step";
import { BlockchainWalletSelection } from "./blockchain-wallet-selection";
import { WalletAddressInput } from "./wallet-address-input";
import { WalletVerificationCode } from "./wallet-verification-code";
import { MintReview } from "./mint-review";
import type { UserBalances } from "@/services/balances.service";
import type { Wallet, Chain } from "@/services/wallet.service";
import { walletService } from "@/services/wallet.service";

interface MintFormProps {
  availableBalance: number;
  initialBalances?: UserBalances | null;
  onMint: (data: MintFormData) => Promise<void>;
  dailyMintRemaining?: number;
  monthlyMintRemaining?: number;
  singleMintLimit?: number;
}

type MintStep =
  | "amount"
  | "verifying"
  | "blockchain-wallet"
  | "wallet"
  | "wallet-verification"
  | "review";

export function MintForm({
  availableBalance,
  initialBalances,
  onMint,
  dailyMintRemaining = 0,
  monthlyMintRemaining = 0,
  singleMintLimit = 0,
}: MintFormProps) {
  const [currentStep, setCurrentStep] = useState<MintStep>("amount");
  const [isMinting, setIsMinting] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<
    "checking" | "success" | "failed"
  >("checking");
  const [verificationMethod, setVerificationMethod] = useState<
    "email" | "phone"
  >("email");
  const [contactInfo, setContactInfo] = useState<string>("");
  const [isVerifyingWallet, setIsVerifyingWallet] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [linkedWalletId, setLinkedWalletId] = useState<string>("");
  const [walletLabel, setWalletLabel] = useState<string>("");
  const [selectedChain, setSelectedChain] = useState<Chain | null>(null);
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null);

  // Use React Query for real-time balance updates
  const { data: balances } = useBalances(initialBalances ?? undefined);
  const currentBalance = balances?.fiat?.available ?? availableBalance;

  // Use amount schema for initial step, full schema will be used later
  const amountForm = useForm<{ amount: number }>({
    resolver: zodResolver(mintAmountSchema),
    defaultValues: {
      amount: 0,
    },
  });

  // Full form for final submission
  const form = useForm<MintFormData>({
    resolver: zodResolver(mintFormSchema),
    defaultValues: {
      amount: 0,
      chainId: "",
      walletId: "",
      walletAddress: "",
      walletLabel: "",
      fiatAccountId: "",
    },
  });

  const watchedAmount = amountForm.watch("amount") || form.watch("amount");
  const watchedChainId = form.watch("chainId");

  // Calculate sGHS to receive (1:1 ratio)
  const sGHSToReceive = watchedAmount || 0;

  const handleAmountSubmit = async (data: { amount: number }) => {
    if (data.amount > currentBalance) {
      toast.error("Insufficient balance", {
        description: `You can only mint up to ${formatCurrency(currentBalance, { currency: "GHS" })}`,
      });
      return;
    }

    // Validate mint limits
    if (dailyMintRemaining <= 0) {
      toast.error("Daily mint limit reached", {
        description: "You have reached your daily mint limit. Please try again tomorrow.",
      });
      return;
    }

    if (monthlyMintRemaining <= 0) {
      toast.error("Monthly mint limit reached", {
        description: "You have reached your monthly mint limit. Please try again next month.",
      });
      return;
    }

    if (singleMintLimit > 0 && data.amount > singleMintLimit) {
      toast.error("Amount exceeds single transaction limit", {
        description: `Maximum amount per transaction is ${formatCurrency(singleMintLimit, { currency: "GHS" })}`,
      });
      return;
    }

    if (data.amount > dailyMintRemaining) {
      toast.error("Amount exceeds daily mint limit", {
        description: `You can only mint up to ${formatCurrency(dailyMintRemaining, { currency: "GHS" })} today.`,
      });
      return;
    }

    if (data.amount > monthlyMintRemaining) {
      toast.error("Amount exceeds monthly mint limit", {
        description: `You can only mint up to ${formatCurrency(monthlyMintRemaining, { currency: "GHS" })} this month.`,
      });
      return;
    }

    form.setValue("amount", data.amount);
    setCurrentStep("verifying");

    // Simulate account verification
    setVerificationStatus("checking");

    // TODO: Replace with actual API call to verify account status
    // Example: const verificationResult = await verifyAccountStatus();
    // For now, simulate verification
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Assume verification passes (replace with actual API call)
      setVerificationStatus("success");
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setCurrentStep("blockchain-wallet");
    } catch (error) {
      setVerificationStatus("failed");
      // Stay on verification step to show error
    }
  };

  const handleChainSelect = async (chainId: string) => {
    form.setValue("chainId", chainId);
    // Fetch chain details for review - do this synchronously if possible
    try {
      const chains = await walletService.getActiveChains();
      const chain = chains.chains.find((c) => c.chainId === chainId);
      if (chain) {
        setSelectedChain(chain);
      }
    } catch (error) {
      console.error("Failed to fetch chain details:", error);
    }
    // Reset wallet selection when chain changes
    form.setValue("walletId", "");
    form.setValue("walletAddress", "");
    setSelectedWallet(null);
    // Don't change step, stay on combined selection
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

  // Fetch missing wallet when we have walletId but no wallet object
  useEffect(() => {
    const ensureWalletLoaded = async () => {
      const walletId = form.watch("walletId");
      if (walletId && !selectedWallet) {
        try {
          const wallet = await walletService.getWalletById(walletId);
          setSelectedWallet(wallet);
        } catch (error) {
          console.error("Failed to fetch wallet details:", error);
        }
      }
    };

    ensureWalletLoaded();
  }, [form.watch("walletId"), selectedWallet]);

  // When entering review step, ensure both chain and wallet are loaded
  useEffect(() => {
    if (currentStep === "review") {
      const fetchMissingData = async () => {
        const walletId = form.watch("walletId");

        // Fetch chain if missing
        if (!selectedChain && watchedChainId) {
          try {
            const chains = await walletService.getActiveChains();
            const chain = chains.chains.find(
              (c) => c.chainId === watchedChainId,
            );
            if (chain) {
              setSelectedChain(chain);
            }
          } catch (error) {
            console.error("Failed to fetch chain details:", error);
          }
        }

        // Fetch wallet if missing
        if (!selectedWallet && walletId) {
          try {
            const wallet = await walletService.getWalletById(walletId);
            setSelectedWallet(wallet);
          } catch (error) {
            console.error("Failed to fetch wallet details:", error);
          }
        }
      };

      fetchMissingData();
    }
  }, [currentStep, watchedChainId, selectedChain, selectedWallet]);

  const handleWalletSelect = async (wallet: Wallet) => {
    // User selected an existing verified wallet
    form.setValue("walletId", wallet.id);
    form.setValue("walletAddress", wallet.address);
    form.setValue("walletLabel", wallet.label);
    setLinkedWalletId(wallet.id);
    setSelectedWallet(wallet);

    // Ensure chain is loaded before proceeding to review
    let chainToUse = selectedChain;
    if (!chainToUse && watchedChainId) {
      try {
        const chains = await walletService.getActiveChains();
        const chain = chains.chains.find((c) => c.chainId === watchedChainId);
        if (chain) {
          chainToUse = chain;
          setSelectedChain(chain);
        } else {
          toast.error("Failed to load chain details");
          return; // Don't proceed if chain can't be loaded
        }
      } catch (error) {
        console.error("Failed to fetch chain details:", error);
        toast.error("Failed to load chain details");
        return; // Don't proceed if chain can't be loaded
      }
    }

    // Only proceed if we have both chain and wallet
    if (chainToUse && wallet) {
      setCurrentStep("review");
    } else {
      toast.error("Please select a blockchain network first");
    }
  };

  const handleAddNewWallet = () => {
    // Only allow adding new wallet if chain is selected
    if (!watchedChainId) {
      toast.error("Please select a blockchain network first");
      return;
    }
    setCurrentStep("wallet");
  };

  const handleFinalSubmit = async (data: MintFormData) => {
    setIsMinting(true);
    try {
      // Validate mint limits before proceeding
      const amount = data.amount;

      // Check if daily limit is 0 (no limit configured) vs remaining is 0 (limit reached)
      if (dailyMintRemaining <= 0) {
        if (dailyMintRemaining === 0 && singleMintLimit === 0 && monthlyMintRemaining === 0) {
          // All limits are 0 - likely a configuration issue
          toast.error("Mint limits not configured", {
            description: "Your account mint limits are not configured. Please contact support.",
          });
        } else {
          // Limit exists but has been reached
          toast.error("Daily mint limit reached", {
            description: `You have reached your daily mint limit of ${formatCurrency(dailyMintRemaining + (amount || 0), { currency: "GHS" })}. Please try again tomorrow.`,
          });
        }
        setIsMinting(false);
        return;
      }

      if (monthlyMintRemaining <= 0) {
        toast.error("Monthly mint limit reached", {
          description: "You have reached your monthly mint limit. Please try again next month.",
        });
        setIsMinting(false);
        return;
      }

      if (singleMintLimit > 0 && amount > singleMintLimit) {
        toast.error("Amount exceeds single transaction limit", {
          description: `Maximum amount per transaction is ${formatCurrency(singleMintLimit, { currency: "GHS" })}`,
        });
        setIsMinting(false);
        return;
      }

      if (amount > dailyMintRemaining) {
        toast.error("Amount exceeds daily mint limit", {
          description: `You can only mint up to ${formatCurrency(dailyMintRemaining, { currency: "GHS" })} today.`,
        });
        setIsMinting(false);
        return;
      }

      if (amount > monthlyMintRemaining) {
        toast.error("Amount exceeds monthly mint limit", {
          description: `You can only mint up to ${formatCurrency(monthlyMintRemaining, { currency: "GHS" })} this month.`,
        });
        setIsMinting(false);
        return;
      }

      // Fetch fiat account ID before minting
      const { fiatAccountsService } = await import(
        "@/services/fiat-accounts.service"
      );
      const defaultFiatAccount =
        await fiatAccountsService.getDefaultFiatAccount();

      if (!defaultFiatAccount) {
        toast.error("No fiat account found. Please add a fiat account first.");
        setIsMinting(false);
        return;
      }

      // Set fiat account ID in form
      form.setValue("fiatAccountId", defaultFiatAccount.id);

      // Include fiat account ID in mint request
      // The onMint handler will redirect to success page
      // Error handling is done by the useMint hook's onError handler
      // which shows the descriptive API error message
      await onMint({
        ...data,
        fiatAccountId: defaultFiatAccount.id,
      });

      // Note: Success toast and redirect are handled in mint-form-client.tsx
      // No need to reset form or change step here as we're redirecting
    } catch (error: any) {
      // The useMint hook's onError handler already shows the API error message
      // Only show a toast here for non-API errors (network errors, etc.)
      // API errors (error.response exists) are already handled by the mutation hook
      if (!error?.response) {
        // Network or other non-API errors that weren't handled by the mutation
        toast.error("Mint failed", {
          description: error?.message || "Please try again",
        });
      }
      // For API errors (error.response exists), the useMint hook's onError
      // already displayed the descriptive message, so we don't show another toast
      setIsMinting(false);
    }
  };

  if (currentStep === "verifying") {
    return (
      <VerificationStep
        status={verificationStatus}
        onVerificationComplete={() => setCurrentStep("blockchain-wallet")}
      />
    );
  }

  // Handler for wallet selection (just sets the selection, doesn't navigate)
  const handleWalletSelection = (wallet: Wallet) => {
    form.setValue("walletId", wallet.id);
    form.setValue("walletAddress", wallet.address);
    form.setValue("walletLabel", wallet.label);
    setLinkedWalletId(wallet.id);
    setSelectedWallet(wallet);
    // Don't navigate - user will click Continue button
  };

  // Handler for continue button (navigates to review)
  const handleContinueToReview = async () => {
    const walletId = form.watch("walletId");
    if (!walletId) {
      toast.error("Please select a wallet");
      return;
    }

    // Get the selected wallet
    const selectedWallet = await walletService
      .getWallets()
      .then((res) => res.wallets.find((w) => w.id === walletId));

    if (!selectedWallet) {
      toast.error("Selected wallet not found");
      return;
    }

    // Now proceed to review with proper data loading
    await handleWalletSelect(selectedWallet);
  };

  if (currentStep === "blockchain-wallet") {
    return (
      <BlockchainWalletSelection
        selectedChainId={watchedChainId}
        selectedWalletId={form.watch("walletId") || null}
        onChainSelect={handleChainSelect}
        onWalletSelect={handleWalletSelection}
        onAddNewWallet={handleAddNewWallet}
        onBack={() => setCurrentStep("amount")}
        onContinue={handleContinueToReview}
      />
    );
  }

  const handleWalletAddressSubmit = async (
    walletAddress: string,
    label: string,
  ) => {
    // Link wallet using the new endpoint
    setIsSendingCode(true);
    try {
      const { walletService } = await import("@/services/wallet.service");

      // First, check if wallet already exists
      let walletId: string;
      let verificationToken: string;

      try {
        const existingWallets = await walletService.getWallets();
        const existingWallet = existingWallets.wallets.find(
          (w) => w.address.toLowerCase() === walletAddress.toLowerCase(),
        );

        if (existingWallet && !existingWallet.isVerified) {
          // Wallet exists but not verified, use existing wallet ID
          walletId = existingWallet.id;
          // Need to get verification token - try linking again or check if we can resend
          // For now, link again to get a new verification token
          const linkResponse = await walletService.linkWallet({
            address: walletAddress,
            preferredChainId: watchedChainId,
            label: label || existingWallet.label || "My Wallet",
          });
          verificationToken = linkResponse.verificationToken;
          walletId = linkResponse.id; // Use the ID from link response
        } else if (existingWallet && existingWallet.isVerified) {
          // Wallet already verified, proceed to review
          walletId = existingWallet.id;
          form.setValue("walletId", walletId);
          form.setValue("walletAddress", walletAddress);
          form.setValue("walletLabel", label || existingWallet.label);
          setSelectedWallet(existingWallet);
          // Skip verification and proceed to review
          setCurrentStep("review");
          return;
        } else {
          // New wallet, link it
          const linkResponse = await walletService.linkWallet({
            address: walletAddress,
            preferredChainId: watchedChainId,
            label: label || "My Wallet",
          });
          walletId = linkResponse.id;
          verificationToken = linkResponse.verificationToken;
        }
      } catch (linkError: any) {
        // If linking fails, check if it's because wallet already exists
        if (
          linkError?.response?.status === 409 ||
          linkError?.response?.status === 400
        ) {
          // Wallet might already exist, try to get it
          const existingWallets = await walletService.getWallets();
          const existingWallet = existingWallets.wallets.find(
            (w) => w.address.toLowerCase() === walletAddress.toLowerCase(),
          );

          if (existingWallet) {
            walletId = existingWallet.id;
            if (existingWallet.isVerified) {
              // Already verified, proceed to review
              form.setValue("walletId", walletId);
              form.setValue("walletAddress", walletAddress);
              form.setValue("walletLabel", label || existingWallet.label);
              setSelectedWallet(existingWallet);
              setCurrentStep("review");
              return;
            } else {
              // Not verified, need to link again to get verification token
              const linkResponse = await walletService.linkWallet({
                address: walletAddress,
                preferredChainId: watchedChainId,
                label: label || existingWallet.label || "My Wallet",
              });
              walletId = linkResponse.id;
              verificationToken = linkResponse.verificationToken;
            }
          } else {
            throw linkError;
          }
        } else {
          throw linkError;
        }
      }

      // Store wallet ID for verification
      setLinkedWalletId(walletId);
      form.setValue("walletId", walletId);
      form.setValue("walletAddress", walletAddress);
      form.setValue("walletLabel", label);

      // Store verification token (will be used in verification step)
      // The verification code will be sent via email/SMS by backend
      // We need to determine the method - for now assume email
      setVerificationMethod("email");
      setContactInfo(""); // Backend handles this
      setCurrentStep("wallet-verification");
    } catch (error: any) {
      toast.error("Failed to link wallet", {
        description:
          error?.response?.data?.message ||
          error?.message ||
          "Please try again",
      });
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerificationCodeVerify = async (code: string) => {
    setIsVerifyingWallet(true);
    try {
      const { walletService } = await import("@/services/wallet.service");

      // Get wallet ID from state or form, with fallback to finding by address
      let walletId = linkedWalletId || form.watch("walletId");

      if (!walletId) {
        // Try to find wallet by address
        const walletAddress = form.watch("walletAddress");
        if (walletAddress) {
          const existingWallets = await walletService.getWallets();
          const existingWallet = existingWallets.wallets.find(
            (w) => w.address.toLowerCase() === walletAddress.toLowerCase(),
          );
          if (existingWallet) {
            walletId = existingWallet.id;
            setLinkedWalletId(walletId);
            form.setValue("walletId", walletId);
          }
        }
      }

      if (!walletId) {
        throw new Error(
          "Wallet ID not found. Please try linking the wallet again.",
        );
      }

      console.log("Verifying wallet with ID:", walletId);
      console.log("Verification token:", code);

      const response = await walletService.verifyWallet(walletId, {
        verificationToken: code,
      });

      console.log("Verification response:", response);
      console.log("Response type:", typeof response);
      console.log("Response keys:", Object.keys(response || {}));
      console.log("Response status:", response?.success);
      console.log("Is verified:", response?.isVerified);
      console.log("Response message:", response?.message);

      // Check if verification was successful
      // The API might return different structures, so check multiple ways
      const message = response?.message || "";
      const isSuccessMessage =
        message.toLowerCase().includes("success") ||
        message.toLowerCase().includes("verified") ||
        message.toLowerCase().includes("wallet verified");

      // Check for success flag (boolean)
      const hasSuccessFlag = response?.success === true;

      // Check for verified flag (boolean)
      const hasVerifiedFlag = response?.isVerified === true;

      // If message indicates success OR flags indicate success, proceed
      // Prioritize message check since API returns "Wallet verified successfully"
      const isSuccessful =
        isSuccessMessage ||
        (hasSuccessFlag && hasVerifiedFlag) ||
        hasVerifiedFlag;

      console.log("Verification check:", {
        message,
        isSuccessMessage,
        hasSuccessFlag,
        hasVerifiedFlag,
        isSuccessful,
        fullResponse: JSON.stringify(response),
      });

      if (isSuccessful) {
        console.log("Verification successful, proceeding to review...");
        // Fetch wallet details for review
        try {
          const walletId = linkedWalletId || form.watch("walletId");
          if (walletId) {
            const wallet = await walletService.getWalletById(walletId);
            setSelectedWallet(wallet);
          }
        } catch (error) {
          console.error("Failed to fetch wallet details:", error);
        }
        // Proceed to review step instead of directly minting
        setCurrentStep("review");
      } else {
        console.error("Verification check failed:", {
          message,
          response: JSON.stringify(response),
          isSuccessMessage,
          hasSuccessFlag,
          hasVerifiedFlag,
        });
        // Don't throw error if message indicates success
        if (isSuccessMessage) {
          console.log("Message indicates success, proceeding to review");
          // Fetch wallet details for review
          try {
            const walletId = linkedWalletId || form.watch("walletId");
            if (walletId) {
              const wallet = await walletService.getWalletById(walletId);
              setSelectedWallet(wallet);
            }
          } catch (error) {
            console.error("Failed to fetch wallet details:", error);
          }
          // Proceed to review step instead of directly minting
          setCurrentStep("review");
        } else {
          throw new Error(response?.message || "Verification failed");
        }
      }
    } catch (error: any) {
      console.error("Verification error:", error);
      console.error("Error response:", error?.response);
      console.error("Error status:", error?.response?.status);
      console.error("Error data:", error?.response?.data);
      throw error;
    } finally {
      setIsVerifyingWallet(false);
    }
  };

  const handleResendVerificationCode = async () => {
    // Resend is handled by backend when linking wallet
    // We can re-link the wallet to get a new verification token
    setIsSendingCode(true);
    try {
      const { walletService } = await import("@/services/wallet.service");

      const walletAddress = form.watch("walletAddress");
      const label = form.watch("walletLabel") || "My Wallet";

      if (!walletAddress) {
        throw new Error("Wallet address is required");
      }

      // Check if wallet already exists
      let walletId = linkedWalletId;

      if (!walletId) {
        // Try to find existing wallet
        try {
          const existingWallets = await walletService.getWallets();
          const existingWallet = existingWallets.wallets.find(
            (w) => w.address.toLowerCase() === walletAddress.toLowerCase(),
          );
          if (existingWallet) {
            walletId = existingWallet.id;
          }
        } catch (err) {
          // Ignore error, will try to link
        }
      }

      // Link wallet to get new verification token
      const response = await walletService.linkWallet({
        address: walletAddress,
        preferredChainId: watchedChainId,
        label,
      });

      // Use the wallet ID from response (might be same or different)
      walletId = response.id;
      setLinkedWalletId(walletId);
      form.setValue("walletId", walletId);

      toast.success("New verification code sent");
    } catch (error: any) {
      throw error;
    } finally {
      setIsSendingCode(false);
    }
  };

  if (currentStep === "wallet") {
    return (
      <WalletAddressInput
        preferredChainId={watchedChainId}
        walletAddress={form.watch("walletAddress") || ""}
        walletLabel={walletLabel}
        onAddressChange={(address) => form.setValue("walletAddress", address)}
        onLabelChange={setWalletLabel}
        onBack={() => setCurrentStep("blockchain-wallet")}
        onSubmit={async (address: string, label: string) => {
          await handleWalletAddressSubmit(address, label);
        }}
        isLoading={isSendingCode}
        amount={watchedAmount}
      />
    );
  }

  if (currentStep === "wallet-verification") {
    return (
      <WalletVerificationCode
        walletAddress={form.watch("walletAddress") || ""}
        chainId={watchedChainId}
        amount={watchedAmount}
        onBack={() => setCurrentStep("wallet")}
        onVerify={handleVerificationCodeVerify}
        onResend={handleResendVerificationCode}
        isLoading={isVerifyingWallet || isMinting}
        verificationMethod={verificationMethod}
        contactInfo={contactInfo}
      />
    );
  }

  if (currentStep === "review") {
    // Show loading state if data is missing
    if (!selectedChain || !selectedWallet) {
      return (
        <Card className="border-none shadow-lg">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Coins className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
              <p className="text-sm text-muted-foreground">
                Loading review details...
              </p>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <MintReview
        amount={watchedAmount}
        chain={selectedChain}
        wallet={selectedWallet}
        onBack={() => setCurrentStep("blockchain-wallet")}
        onMint={() => handleFinalSubmit(form.getValues())}
        isMinting={isMinting}
      />
    );
  }

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Coins className="h-6 w-6 text-primary" />
          Mint sGHS Tokens
        </CardTitle>
        <CardDescription>
          Convert your GHS balance to sGHS tokens on the blockchain
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Available Balance */}
        <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                Available Balance
              </p>
              <p className="text-2xl font-semibold tabular-nums">
                {formatCurrency(currentBalance, { currency: "GHS" })}
              </p>
            </div>
            <WalletIcon className="h-8 w-8 text-muted-foreground" />
          </div>
        </div>

        <Separator />

        {/* Amount Input */}
        <Form {...amountForm}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              amountForm.handleSubmit(
                (data) => {
                  console.log("Form submitted with data:", data);
                  handleAmountSubmit(data);
                },
                (errors) => {
                  console.log("Form validation errors:", errors);
                  toast.error("Please enter a valid amount");
                },
              )();
            }}
            className="space-y-6"
          >
            <FormField
              control={amountForm.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount to Mint</FormLabel>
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
                        <span className="text-sm font-medium text-muted-foreground">
                          GHS
                        </span>
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage />
                  {watchedAmount > currentBalance && (
                    <Alert variant="destructive" className="mt-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Amount exceeds available balance. Maximum:{" "}
                        {formatCurrency(currentBalance, { currency: "GHS" })}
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
                    <span className="text-muted-foreground">
                      You will receive
                    </span>
                    <span className="font-semibold text-primary">
                      {formatCurrency(sGHSToReceive, { currency: "sGHS" })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Exchange rate</span>
                    <span>1 GHS = 1 sGHS</span>
                  </div>
                </div>
              </div>
            )}

            <Separator />

            {/* Info Alert */}
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription className="text-sm">
                <strong>1:1 Conversion:</strong> Your GHS will be converted to
                sGHS tokens at a 1:1 ratio. The tokens will be sent to your
                selected blockchain wallet address.
              </AlertDescription>
            </Alert>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={
                !watchedAmount ||
                watchedAmount <= 0 ||
                watchedAmount > currentBalance
              }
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
