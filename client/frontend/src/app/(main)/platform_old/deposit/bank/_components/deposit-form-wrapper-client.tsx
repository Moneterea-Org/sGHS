"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Building2, CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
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

import { DepositFormClient } from "./deposit-form-client";
import type {
  DepositFormData,
  DepositMethodType,
  PlatformAccount,
  UserInfo,
  FiatAccount,
  PaymentAccount,
  DepositInitiateRequest,
} from "./schema";

interface DepositFormWrapperClientProps {
  selectedMethod: DepositMethodType;
  userInfo: UserInfo;
  defaultBankAccount?: PlatformAccount | null;
  fiatAccounts: FiatAccount[];
  paymentAccounts: PaymentAccount[];
}

export function DepositFormWrapperClient({
  selectedMethod,
  userInfo,
  defaultBankAccount,
  fiatAccounts,
  paymentAccounts,
}: DepositFormWrapperClientProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<DepositFormData | null>(null);
  const [selectedFiatAccountId, setSelectedFiatAccountId] = useState<string>("");
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    // Set default fiat account if available
    const defaultFiatAccount = fiatAccounts.find((acc) => acc.isDefault && acc.type === "BANK");
    if (defaultFiatAccount) {
      setSelectedFiatAccountId(defaultFiatAccount.id);
    } else if (fiatAccounts.length > 0 && fiatAccounts[0].type === "BANK") {
      setSelectedFiatAccountId(fiatAccounts[0].id);
    }
  }, [fiatAccounts]);

  const handleDepositSubmit = async (formData: DepositFormData) => {
    console.log("handleDepositSubmit called with:", formData);
    // Check if user has fiat accounts
    const bankFiatAccounts = fiatAccounts.filter((acc) => acc.type === "BANK" && acc.isActive);
    console.log("bankFiatAccounts:", bankFiatAccounts);
    
    if (bankFiatAccounts.length === 0) {
      toast.error("No bank accounts available", {
        description: "Please add a bank account before making a deposit.",
      });
      return;
    }

    // Auto-select default or first account if not already selected
    if (!selectedFiatAccountId) {
      const defaultAccount = bankFiatAccounts.find((acc) => acc.isDefault) || bankFiatAccounts[0];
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
      toast.error("Please select a bank account");
      return;
    }

    const accountId = fiatAccountId || selectedFiatAccountId;
    setIsLoading(true);

    try {
      // Find the selected payment account (platform account)
      const selectedPaymentAccount = paymentAccounts.find(
        (acc) => acc.type === "BANK_TRANSFER"
      );

      if (!selectedPaymentAccount) {
        toast.error("Payment account not found");
        setIsLoading(false);
        return;
      }

      const payload: DepositInitiateRequest = {
        fiatAmount: formData.amount,
        fiatAccountId: accountId,
        paymentMethod: "BANK_TRANSFER",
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
        router.push(`/platform/deposit/bank/${depositId}/success`);
      } else {
        console.error("Could not find deposit ID in response:", response.data);
        // Close dialog and show toast only if redirect fails
        setShowConfirmDialog(false);
        setPendingFormData(null);
        toast.success("Deposit initiated successfully!", {
          description: `${formData.amount} GHS deposit via bank transfer is being processed`,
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
      toast.error("Please select a bank account");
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

  const bankFiatAccounts = fiatAccounts.filter((acc) => acc.type === "BANK" && acc.isActive);
  const selectedFiatAccount = bankFiatAccounts.find((acc) => acc.id === selectedFiatAccountId);

  console.log("Dialog state:", { showConfirmDialog, pendingFormData, bankFiatAccounts });

  return (
    <>
      <DepositFormClient
        selectedMethod={selectedMethod}
        userInfo={userInfo}
        onSubmit={handleDepositSubmit}
        isLoading={isLoading}
        defaultBankAccount={defaultBankAccount}
      />

      {/* Confirmation Dialog */}
      {pendingFormData && (
        <DepositConfirmDialog
          open={showConfirmDialog}
          onOpenChange={setShowConfirmDialog}
          formData={pendingFormData}
          fiatAccounts={bankFiatAccounts}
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
            This is the bank account you&apos;re sending from, please confirm your deposit.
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
          {/* {fiatAccounts.length > 1 ? (
            <div className="space-y-2">
              <Label htmlFor="fiat-account">Select Bank Account</Label>
              <Select
                value={selectedFiatAccountId}
                onValueChange={onFiatAccountChange}
                disabled={isLoading}
              >
                <SelectTrigger id="fiat-account">
                  <SelectValue placeholder="Select bank account" />
                </SelectTrigger>
                <SelectContent>
                  {fiatAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      <div className="flex items-center gap-2">
                        <Building2 className="size-4" />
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
              <Label>Bank Account</Label>
              <div className="p-3 rounded-lg border bg-muted/50">
                <div className="flex items-center gap-2">
                  <Building2 className="size-4 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">{selectedFiatAccount?.accountName}</div>
                    <div className="text-xs text-muted-foreground">
                      {selectedFiatAccount?.provider} • {selectedFiatAccount?.accountNumber}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )} */}

          {/* Selected Account Details */}
          {selectedFiatAccount && (
            <div className="p-4 rounded-lg border border-primary/20 bg-primary/5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="size-5 text-primary mt-0.5 shrink-0" />
                <div className="flex-1 space-y-1">
                  <div className="font-medium">{selectedFiatAccount.accountName}</div>
                  <div className="text-sm text-muted-foreground">
                    {selectedFiatAccount.provider}
                  </div>
                  <div className="text-sm text-muted-foreground font-mono">
                    {selectedFiatAccount.accountNumber}
                  </div>
                  {selectedFiatAccount.balance && (
                    <div className="text-sm text-muted-foreground pt-1">
                      Balance: {formatCurrency(parseFloat(selectedFiatAccount.balance), {
                        currency: selectedFiatAccount.currency,
                      })}
                    </div>
                  )}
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

