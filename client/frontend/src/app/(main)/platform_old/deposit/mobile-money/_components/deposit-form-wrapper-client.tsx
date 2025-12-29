"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Smartphone, CheckCircle2, Loader2, Plus, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/axios";
import { formatCurrency } from "@/lib/utils";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { DepositFormClient } from "./deposit-form-client";
import { AddFiatAccountForm } from "./add-fiat-account-form";
import type {
  DepositFormData,
  DepositMethodType,
  MobileMoneyPlatformAccount,
  UserInfo,
  FiatAccount,
  PaymentAccount,
  DepositInitiateRequest,
  CreateFiatAccountFormData,
} from "./schema";

interface DepositFormWrapperClientProps {
  selectedMethod: DepositMethodType;
  userInfo: UserInfo;
  defaultMobileMoneyAccount?: MobileMoneyPlatformAccount | null;
  fiatAccounts: FiatAccount[];
  paymentAccounts: PaymentAccount[];
}

export function DepositFormWrapperClient({
  selectedMethod,
  userInfo,
  defaultMobileMoneyAccount,
  fiatAccounts,
  paymentAccounts,
}: DepositFormWrapperClientProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<DepositFormData | null>(null);
  const [selectedFiatAccountId, setSelectedFiatAccountId] = useState<string>("");
  const [showAddAccountForm, setShowAddAccountForm] = useState(false);
  const router = useRouter();

  console.log("selectedMethod in deposit form wrapper client:", selectedMethod);

  useEffect(() => {
    setMounted(true);
    // Set default fiat account if available (mobile money type)
    const defaultFiatAccount = fiatAccounts.find((acc) => acc.isDefault && acc.type === "MOMO");
    if (defaultFiatAccount) {
      setSelectedFiatAccountId(defaultFiatAccount.id);
    } else if (fiatAccounts.length > 0 && fiatAccounts[0].type === "MOMO") {
      setSelectedFiatAccountId(fiatAccounts[0].id);
    }
  }, [fiatAccounts]);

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
      return response.data;
    },
    onSuccess: () => {
      toast.success("Mobile money account added successfully!", {
        description: "You can now make deposits using this account.",
      });
      setShowAddAccountForm(false);
      // Refresh the page to get updated fiat accounts
      router.refresh();
    },
    onError: (error: any) => {
      const message =
        error.response?.data?.message ||
        "Failed to add mobile money account. Please try again.";
      toast.error(message);
    },
  });

  const handleAddAccount = async (data: CreateFiatAccountFormData) => {
    await createFiatAccountMutation.mutateAsync(data);
  };

  const handleDepositSubmit = async (formData: DepositFormData) => {
    console.log("handleDepositSubmit called with:", formData);  
    // Check if user has mobile money fiat accounts
    // const mobileMoneyFiatAccounts = fiatAccounts.filter((acc) => acc.type === "MOBILE_MONEY" && acc.isActive);
    const mobileMoneyFiatAccounts = fiatAccounts.filter((acc) => acc.type === "MOMO");

    console.log("mobileMoneyFiatAccounts:", mobileMoneyFiatAccounts);
    
    if (mobileMoneyFiatAccounts.length === 0) {
      toast.error("No mobile money accounts available", {
        description: "Please add a mobile money account before making a deposit.",
      });
      return;
    }

    // Auto-select default or first account if not already selected
    if (!selectedFiatAccountId) {
      const defaultAccount = mobileMoneyFiatAccounts.find((acc) => acc.isDefault) || mobileMoneyFiatAccounts[0];
      if (defaultAccount) {
        console.log("Auto-selecting account:", defaultAccount.id);
        setSelectedFiatAccountId(defaultAccount.id);
      }
    }

    // Always show confirmation dialog (stays open until success)
    console.log("Setting pendingFormData and showing dialog");
    // Use functional updates to ensure state is set correctly
    setPendingFormData(() => formData);
    setShowConfirmDialog(() => true);
    console.log("State should be updated now");
  };

  const initiateDeposit = async (formData: DepositFormData, fiatAccountId: string) => {
    if (!selectedFiatAccountId && !fiatAccountId) {
      toast.error("Please select a mobile money account");
      return;
    }

    const accountId = fiatAccountId || selectedFiatAccountId;
    setIsLoading(true);

    try {
      // Find the selected payment account (platform account)
      const selectedPaymentAccount = paymentAccounts.find(
        (acc) => acc.type === "MOBILE_MONEY"
      );

      if (!selectedPaymentAccount) {
        toast.error("Payment account not found");
        setIsLoading(false);
        return;
      }

      const payload: DepositInitiateRequest = {
        fiatAmount: formData.amount,
        fiatAccountId: accountId,
        paymentMethod: "MOBILE_MONEY",
        paymentAccountId: selectedPaymentAccount.id,
        referenceNumber: formData.referenceNumber,
      };

      console.log("Initiating deposit with payload:", payload);

      const response = await api.post("/transactions/fiat/deposit/initiate", payload);

      console.log("Deposit initiated successfully:", response.data);

      // Handle different response structures (direct ID, nested in data/deposit, or depositId)
      const depositData = response.data;
      const depositId = depositData?.id || depositData?.depositId || depositData?.data?.id || depositData?.deposit?.id;

      console.log("Attempting redirect. Deposit ID:", depositId);

      if (depositId) {
        // Redirect immediately - don't wait for toast or dialog close
        router.push(`/platform/deposit/mobile-money/${depositId}/success`);
      } else {
        console.error("Could not find deposit ID in response:", response.data);
        // Close dialog and show toast only if redirect fails
        setShowConfirmDialog(false);
        setPendingFormData(null);
        toast.success("Deposit initiated successfully!", {
          description: `${formData.amount} GHS deposit via mobile money is being processed`,
        });
      }
    } catch (error: any) {
      console.error("Failed to initiate deposit:", error);
      const message =
        error.response?.data?.message ||
        "Failed to initiate deposit. Please try again or contact support if the issue persists.";
      toast.error("Failed to initiate deposit", {
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmDeposit = async () => {
    if (!pendingFormData || !selectedFiatAccountId) {
      toast.error("Please select a mobile money account");
      return;
    }

    await initiateDeposit(pendingFormData, selectedFiatAccountId);
  };

  // Prevent hydration mismatch by only rendering after client-side mount
  if (!mounted) {
    return (
      <div className="w-full border-none shadow-lg rounded-lg p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3 mx-auto" />
          <div className="h-4 bg-muted rounded w-1/2 mx-auto" />
          <div className="h-64 bg-muted rounded" />
        </div>
      </div>
    );
  }

  // const mobileMoneyFiatAccounts = fiatAccounts.filter((acc) => acc.type === "MOBILE_MONEY" && acc.isActive);
  const mobileMoneyFiatAccounts = fiatAccounts.filter((acc) => acc.type === "MOMO");

  console.log("mobileMoneyFiatAccounts in deposit form wrapper client:", mobileMoneyFiatAccounts);

  // Show empty state if no mobile money fiat accounts
  if (mobileMoneyFiatAccounts.length === 0) {
    // Show the add account form if user clicked to add
    if (showAddAccountForm) {
      return (
        <div className="w-full">
          <Card className="w-full border-none shadow-lg mb-6">
            <CardHeader className="pb-4 pt-6">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddAccountForm(false)}
                  className="h-8 w-8 p-0"
                >
                  <ArrowRight className="size-4 rotate-180" />
                </Button>
                <div>
                  <CardTitle className="text-xl font-light tracking-tight">
                    Add Mobile Money Account
                  </CardTitle>
                  <CardDescription className="text-sm mt-1">
                    Add your mobile money account to start making deposits
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
          <AddFiatAccountForm
            onSubmit={handleAddAccount}
            isLoading={createFiatAccountMutation.isPending}
            initialType="MOMO"
            lockType={true}
          />
        </div>
      );
    }

    // Show empty state with button to add account
    return (
      <Card className="w-full border-none shadow-lg">
        <CardHeader className="text-center pb-4 pt-6">
          <div className="flex items-center justify-center mb-3">
            <div className="rounded-full bg-primary/10 p-4">
              <Smartphone className="size-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-light tracking-tight">
            No Mobile Money Account
          </CardTitle>
          <CardDescription className="text-sm mt-1.5 text-muted-foreground max-w-md mx-auto">
            You need to add a mobile money account before you can make deposits. 
            This account will be used to send funds to the platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 px-6 pb-8">
          <div className="space-y-3">
            <div className="p-4 rounded-lg border border-border/50 bg-muted/30">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-primary/10 p-2 mt-0.5">
                  <Smartphone className="size-4 text-primary" />
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-semibold text-sm">Why add a mobile money account?</h4>
                  <p className="text-xs text-muted-foreground">
                    Your mobile money account is required to send funds to the platform&apos;s 
                    mobile money account when making deposits. This ensures secure and verified transactions.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 pt-2">
            <Button
              className="w-full h-11 text-sm font-semibold"
              size="lg"
              onClick={() => setShowAddAccountForm(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Mobile Money Fiat Account
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              After adding your account, you&apos;ll be able to make deposits instantly
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const selectedFiatAccount = mobileMoneyFiatAccounts.find((acc) => acc.id === selectedFiatAccountId);

  console.log("Dialog state:", { showConfirmDialog, pendingFormData, mobileMoneyFiatAccounts });

  return (
    <>
      <DepositFormClient
        selectedMethod={selectedMethod}
        userInfo={userInfo}
        onSubmit={handleDepositSubmit}
        isLoading={isLoading}
        defaultMobileMoneyAccount={defaultMobileMoneyAccount}
      />

      {/* Confirmation Dialog */}
      {pendingFormData && (
        <DepositConfirmDialog
          open={showConfirmDialog}
          onOpenChange={setShowConfirmDialog}
          formData={pendingFormData}
          fiatAccounts={mobileMoneyFiatAccounts}
          selectedFiatAccountId={selectedFiatAccountId}
          onFiatAccountChange={setSelectedFiatAccountId}
          onConfirm={handleConfirmDeposit}
          isLoading={isLoading}
          selectedFiatAccount={selectedFiatAccount}
        />
      )}
    </>
  );
}

// Deposit Confirmation Dialog Component
interface DepositConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: DepositFormData | null;
  fiatAccounts: FiatAccount[];
  selectedFiatAccountId: string;
  onFiatAccountChange: (accountId: string) => void;
  onConfirm: () => void;
  isLoading: boolean;
  selectedFiatAccount?: FiatAccount;
}

function DepositConfirmDialog({
  open,
  onOpenChange,
  formData,
  fiatAccounts,
  selectedFiatAccountId,
  onFiatAccountChange,
  onConfirm,
  isLoading,
  selectedFiatAccount,
}: DepositConfirmDialogProps) {
  if (!formData) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={(open) => !isLoading && onOpenChange(open)}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => isLoading && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Confirm Deposit</DialogTitle>
          <DialogDescription>
            Select the mobile money account you&apos;re sending from and confirm your deposit
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Deposit Amount Summary */}
          <div className="p-4 rounded-lg border bg-muted/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Deposit Amount
              </span>
              <span className="text-lg font-semibold">
                {formatCurrency(formData.amount, { currency: formData.currency })}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-border/50">
              <span className="text-sm font-medium text-muted-foreground">
                Reference Number
              </span>
              <span className="text-sm font-mono font-semibold">
                {formData.referenceNumber}
              </span>
            </div>
          </div>

          {/* Fiat Account Selection */}
          {fiatAccounts.length > 1 ? (
            <div className="space-y-2">
              <Label htmlFor="fiat-account">Select Mobile Money Account</Label>
              <Select
                value={selectedFiatAccountId}
                onValueChange={onFiatAccountChange}
                disabled={isLoading}
              >
                <SelectTrigger id="fiat-account">
                  <SelectValue placeholder="Select mobile money account" />
                </SelectTrigger>
                <SelectContent>
                  {fiatAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      <div className="flex items-center gap-2">
                        <Smartphone className="size-4" />
                        <div className="flex-1">
                          <div className="font-medium">{account.accountName}</div>
                          <div className="text-xs text-muted-foreground">
                            {account.provider} • {account.accountNumber}
                            {account.isDefault && (
                              <span className="ml-2 text-primary">(Default)</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Mobile Money Account</Label>
              <div className="p-3 rounded-lg border bg-muted/50">
                <div className="flex items-center gap-2">
                  <Smartphone className="size-4 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">{selectedFiatAccount?.accountName}</div>
                    <div className="text-xs text-muted-foreground">
                      {selectedFiatAccount?.provider} • {selectedFiatAccount?.accountNumber}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isLoading || !selectedFiatAccountId}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              "Confirm Deposit"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

