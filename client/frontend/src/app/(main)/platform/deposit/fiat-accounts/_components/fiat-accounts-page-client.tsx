"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Confetti from "react-confetti";
import { CheckCircle2, Sparkles, ArrowRight, Building2, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AddFiatAccountForm } from "./add-fiat-account-form";
import { BankDetailsCard } from "./bank-details-card";
import { VerifyFiatAccountDialog } from "./verify-fiat-account-dialog";
import { type CreateFiatAccountFormData } from "./schema";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/axios";
import { toast } from "sonner";

interface FiatAccountsPageClientProps {
  user: {
    firstName?: string;
    lastName?: string;
  };
}

export function FiatAccountsPageClient({
  user,
}: FiatAccountsPageClientProps) {
  const router = useRouter();
  const [showConfetti, setShowConfetti] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [selectedType, setSelectedType] = useState<string>("");
  const [initialAccountType, setInitialAccountType] = useState<"BANK" | "MOMO">("BANK");
  const [windowSize, setWindowSize] = useState({
    width: 0,
    height: 0,
  });
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
  const [pendingAccountId, setPendingAccountId] = useState<string | null>(null);
  const [pendingAccountType, setPendingAccountType] = useState<"BANK" | "MOMO">("BANK");

  useEffect(() => {
    // Set window size for confetti
    setWindowSize({
      width: window.innerWidth,
      height: window.innerHeight,
    });

    // Stop confetti after 5 seconds
    const timer = setTimeout(() => {
      setShowConfetti(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  // Create fiat account mutation
  const createFiatAccountMutation = useMutation({
    mutationFn: async (data: CreateFiatAccountFormData) => {
      const payload = {
        type: data.type,
        accountName: data.accountName,
        accountNumber: data.accountNumber,
        provider: data.provider,
        currency: data.currency,
        label: data.label,
        description: data.description,
      };

      console.log("Submitting fiat account:", payload);

      const response = await api.post("/fiat-accounts", payload);
      return { ...response.data, accountType: data.type };
    },
    onSuccess: (data) => {
      // Show custom message if provided, otherwise default
      const message = data.message || "Fiat account added successfully!";
      toast.success(message);

      // Extract account ID from response (handles both response formats)
      const accountId = data.account?.id || data.id;

      if (accountId) {
        // Show verification dialog
        setPendingAccountId(accountId);
        setPendingAccountType(data.accountType);
        setVerifyDialogOpen(true);
      } else {
        // Fallback: redirect if no account ID (shouldn't happen)
        const depositRoute = data.accountType === "BANK" ? "bank" : "mobile-money";
        setTimeout(() => {
          router.push(`/platform/deposit/${depositRoute}`);
        }, 1500);
      }
    },
    onError: (error: any) => {
      const message =
        error.response?.data?.message ||
        "Failed to add fiat account. Please try again.";
      toast.error(message);
    },
  });

  // Verify fiat account mutation
  const verifyFiatAccountMutation = useMutation({
    mutationFn: async ({
      accountId,
      code,
    }: {
      accountId: string;
      code: string;
    }) => {
      const response = await api.post(`/fiat-accounts/verify/${accountId}`, {
        verificationCode: code,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Account verified successfully!");
      setVerifyDialogOpen(false);

      // Redirect after verification
      const depositRoute = pendingAccountType === "BANK" ? "bank" : "mobile-money";
      setTimeout(() => {
        router.push(`/platform/deposit/${depositRoute}`);
      }, 1000);
    },
    onError: (error: any) => {
      // Error is handled in the dialog component
      throw error;
    },
  });

  // Resend verification code mutation
  const resendVerificationMutation = useMutation({
    mutationFn: async (accountId: string) => {
      const response = await api.post(`/fiat-accounts/${accountId}/resend-verification`);
      return response.data;
    },
    onError: (error: any) => {
      // Error is handled in the dialog component
      throw error;
    },
  });

  const handleAddAccount = async (data: CreateFiatAccountFormData) => {
    await createFiatAccountMutation.mutateAsync(data);
  };

  const handleVerifyAccount = async (accountId: string, code: string) => {
    await verifyFiatAccountMutation.mutateAsync({ accountId, code });
  };

  const handleResendVerification = async (accountId: string) => {
    await resendVerificationMutation.mutateAsync(accountId);
  };

  const handleProviderChange = (provider: string, type: string) => {
    setSelectedProvider(provider);
    setSelectedType(type);
  };

  const userName =
    user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : "there";

  return (
    <div className="relative min-h-screen">
      {/* Confetti */}
      {showConfetti && (
        <Confetti
          width={windowSize.width}
          height={windowSize.height}
          recycle={false}
          numberOfPieces={200}
          gravity={0.3}
        />
      )}

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Congratulations Card */}
        {!showForm && (
          <Card className="mb-8 border-2 border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background">
            <CardHeader className="text-center space-y-4 pb-4">
              <div className="mx-auto size-20 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle2 className="size-12 text-primary" />
              </div>
              <div className="space-y-2">
                <CardTitle className="text-3xl font-bold">
                  🎉 Congratulations, {userName}! 🎉
                </CardTitle>
                <CardDescription className="text-lg">
                  Your KYC verification has been approved!
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                  <Sparkles className="size-5 text-primary" />
                  <p className="text-base">
                    You&apos;re all set to start using sGHS! Your account has
                    been verified and you can now make deposits and
                    withdrawals.
                  </p>
                  <Sparkles className="size-5 text-primary" />
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm font-medium text-foreground mb-2">
                    One more thing...
                  </p>
                  <p className="text-sm text-muted-foreground mb-6">
                    To get started, you&apos;ll need to add a fiat account
                    (bank or mobile money) to receive deposits and make
                    withdrawals.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-4 justify-center items-stretch sm:items-center">
                    <Button
                      onClick={() => {
                        setInitialAccountType("BANK");
                        setShowForm(true);
                      }}
                      size="lg"
                      variant="default"
                      className="gap-2 flex-1 sm:flex-initial min-w-[200px] shadow-md hover:shadow-lg transition-shadow"
                    >
                      <Building2 className="size-5" />
                      Add Bank Account
                      <ArrowRight className="size-4" />
                    </Button>
                    <Button
                      onClick={() => {
                        setInitialAccountType("MOMO");
                        setShowForm(true);
                      }}
                      size="lg"
                      variant="outline"
                      className="gap-2 flex-1 sm:flex-initial min-w-[200px] border-2 hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      <Smartphone className="size-5" />
                      Add Mobile Money
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Add Fiat Account Form */}
        {showForm && (
          <div className="space-y-4">
            <Button
              variant="ghost"
              onClick={() => {
                setShowForm(false);
                setSelectedProvider("");
                setSelectedType("");
                setInitialAccountType("BANK");
              }}
              className="mb-4"
            >
              ← Back
            </Button>
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr_1fr] gap-6 items-start">
              {/* First column - Bank details card */}
              <div className="lg:sticky lg:top-6 flex justify-end">
                {selectedProvider && selectedType === "BANK" ? (
                  <BankDetailsCard bankName={selectedProvider} />
                ) : (
                  <div className="hidden lg:block" />
                )}
              </div>

              {/* Middle column - Form (always centered) */}
              <div className="flex justify-center w-full">
                <AddFiatAccountForm
                  onSubmit={handleAddAccount}
                  isLoading={createFiatAccountMutation.isPending}
                  onProviderChange={handleProviderChange}
                  initialType={initialAccountType}
                  lockType={true}
                />
              </div>

              {/* Third column - Empty space */}
              <div className="hidden lg:block" />
            </div>
          </div>
        )}

        {/* Verification Dialog */}
        <VerifyFiatAccountDialog
          open={verifyDialogOpen}
          onOpenChange={setVerifyDialogOpen}
          accountId={pendingAccountId}
          accountType={pendingAccountType}
          onVerify={handleVerifyAccount}
          isVerifying={verifyFiatAccountMutation.isPending}
          onResend={handleResendVerification}
        />
      </div>
    </div>
  );
}

