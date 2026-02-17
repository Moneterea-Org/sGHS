"use client";

import React, { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  Copy,
  Check,
  CheckCircle,
  AlertCircle,
  Banknote,
  ChevronRight,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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

import {
  DepositFormSchema,
  type DepositFormData,
  type DepositMethodType,
  type UserInfo,
  type PlatformAccount,
} from "./schema";

interface DepositFormClientProps {
  selectedMethod: DepositMethodType | null;
  userInfo: UserInfo;
  onSubmit: (data: DepositFormData) => void | Promise<void>;
  isLoading?: boolean;
  defaultBankAccount?: PlatformAccount | null;
}

export function DepositFormClient({
  selectedMethod,
  userInfo,
  onSubmit,
  isLoading = false,
  defaultBankAccount,
}: DepositFormClientProps) {
  const [estimatedFee, setEstimatedFee] = useState(0);
  const [, setSghsToReceive] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedBankAccount, setSelectedBankAccount] =
    useState<PlatformAccount | null>(defaultBankAccount || null);
  const [isBankDialogOpen, setIsBankDialogOpen] = useState(false);

  const form = useForm<DepositFormData>({
    resolver: zodResolver(DepositFormSchema),
    defaultValues: {
      method: "BANK_TRANSFER",
      provider: "",
      amount: 0,
      currency: "GHS",
      sourceOfFunds: "",
      purpose: "",
      referenceNumber: "",
    },
  });

  const watchedAmount = form.watch("amount");

  // Get all bank accounts - memoized to prevent dependency array issues
  const bankAccounts = React.useMemo(() => {
    const accounts =
      (selectedMethod?.platformAccounts?.filter(
        (account) => "bankCode" in account,
      ) as PlatformAccount[]) || [];
    console.log("bankAccounts computed:", accounts);
    console.log(
      "selectedMethod.platformAccounts:",
      selectedMethod?.platformAccounts,
    );
    return accounts;
  }, [selectedMethod?.platformAccounts]);

  // Set default bank account on mount or when bank accounts change
  // Only run if no default was provided from props
  React.useEffect(() => {
    if (defaultBankAccount) {
      // If default is provided, ensure it's still in the list
      if (
        bankAccounts.length > 0 &&
        bankAccounts.some((acc) => acc.bankCode === defaultBankAccount.bankCode)
      ) {
        setSelectedBankAccount(defaultBankAccount);
        // Auto-set provider in form
        form.setValue("provider", defaultBankAccount.bankCode);
      } else if (bankAccounts.length > 0) {
        setSelectedBankAccount(bankAccounts[0]);
        // Auto-set provider in form
        form.setValue("provider", bankAccounts[0].bankCode);
      }
      return;
    }

    // Only set default if no default was provided
    if (bankAccounts.length > 0) {
      // Reset selection if no selection exists or current selection is not in the new list
      if (
        !selectedBankAccount ||
        !bankAccounts.some(
          (acc) => acc.bankCode === selectedBankAccount.bankCode,
        )
      ) {
        const firstAccount = bankAccounts[0];
        setSelectedBankAccount(firstAccount);
        // Auto-set provider in form
        form.setValue("provider", firstAccount.bankCode);
      }
    } else if (selectedBankAccount) {
      setSelectedBankAccount(null);
      form.setValue("provider", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankAccounts, defaultBankAccount]); // Include defaultBankAccount in deps

  // Auto-set provider when selectedBankAccount changes
  React.useEffect(() => {
    if (selectedBankAccount) {
      form.setValue("provider", selectedBankAccount.bankCode);
    }
  }, [selectedBankAccount, form]);

  // Calculate fees, sGHS to receive, and total amount
  React.useEffect(() => {
    if (selectedMethod && watchedAmount > 0) {
      const fee = selectedMethod.fee;
      setEstimatedFee(fee);
      setSghsToReceive(watchedAmount - fee);
      setTotalAmount(watchedAmount + fee);
    } else {
      setEstimatedFee(0);
      setSghsToReceive(0);
      setTotalAmount(0);
    }
  }, [watchedAmount, selectedMethod]);

  const handleSubmit = async (data: DepositFormData) => {
    console.log("DepositFormClient handleSubmit called with:", data);
    try {
      await onSubmit(data);
    } catch (error) {
      console.error("Error in handleSubmit:", error);
    }
  };

  const handleFormError = (errors: any) => {
    console.log("Form validation errors:", errors);
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success("Copied to clipboard", {
        description: `${field} copied successfully`,
      });
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      toast.error("Failed to copy", {
        description: "Please try again",
      });
    }
  };

  const handleBankSelect = (account: PlatformAccount) => {
    setSelectedBankAccount(account);
    // Set provider in form when bank is manually selected
    form.setValue("provider", account.bankCode);
    setIsBankDialogOpen(false);
    toast.success("Bank account selected", {
      description: `${account.bankName} has been selected for your deposit`,
    });
  };

  // Use dynamic limits from user's KYC tier instead of hardcoded method limits
  const minAmount = userInfo.minimumDeposit ?? selectedMethod?.minAmount ?? 0;

  const isAmountValid = watchedAmount > 0 && watchedAmount >= minAmount;
  const isKYCVerified = userInfo.kycStatus === "verified";

  if (!selectedMethod) {
    return null;
  }

  const hasMultipleBanks = bankAccounts.length > 1;
  console.log(
    "hasMultipleBanks:",
    hasMultipleBanks,
    "bankAccounts.length:",
    bankAccounts.length,
  );

  return (
    <Card className="w-full border-none shadow-lg">
      <CardHeader className="text-center pb-4 pt-6">
        <div className="flex items-center justify-center mb-3">
          <div className="rounded-full bg-primary/10 p-3">
            <Building2 className="size-7 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl font-light tracking-tight">
          Add Funds via Bank Transfer
        </CardTitle>
        <CardDescription className="text-sm mt-1.5 text-muted-foreground">
          Transfer Ghana Cedis to your sGHS wallet through our secure bank
          account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-6 pb-6">
        {/* Bank Account Details */}
        {selectedBankAccount && "bankCode" in selectedBankAccount && (
          <div className="space-y-3">
            <div className="text-center mb-3">
              <h3 className="text-lg font-semibold mb-1">
                Platform Bank Account
              </h3>
              <p className="text-xs text-muted-foreground">
                Transfer the exact amount to our platform account. Copy the
                details below.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-border bg-gradient-to-br from-primary/5 via-muted/30 to-muted/10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-base">
                    {selectedBankAccount.bankName}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Bank Code: {selectedBankAccount.bankCode}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {selectedBankAccount.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>

              <Separator className="my-3" />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground text-sm font-medium">
                    Account Name
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold">
                      {selectedBankAccount.accountName}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={() =>
                        copyToClipboard(
                          selectedBankAccount.accountName,
                          `Account Name-${selectedBankAccount.bankCode}`,
                        )
                      }
                    >
                      {copiedField ===
                      `Account Name-${selectedBankAccount.bankCode}` ? (
                        <Check className="size-3.5 text-green-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground text-sm font-medium">
                    Account Number
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold">
                      {selectedBankAccount.accountNumber}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={() =>
                        copyToClipboard(
                          selectedBankAccount.accountNumber,
                          `Account Number-${selectedBankAccount.bankCode}`,
                        )
                      }
                    >
                      {copiedField ===
                      `Account Number-${selectedBankAccount.bankCode}` ? (
                        <Check className="size-3.5 text-green-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                {selectedBankAccount.branchCode && (
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-muted-foreground text-sm font-medium">
                      Branch Code
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold">
                        {selectedBankAccount.branchCode}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() =>
                          copyToClipboard(
                            selectedBankAccount.branchCode || "",
                            `Branch Code-${selectedBankAccount.bankCode}`,
                          )
                        }
                      >
                        {copiedField ===
                        `Branch Code-${selectedBankAccount.bankCode}` ? (
                          <Check className="size-3.5 text-green-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit, handleFormError)}
            className="space-y-4"
          >
            {/* Hidden provider field - automatically set by selected bank */}
            <FormField
              control={form.control}
              name="provider"
              render={({ field }) => <input type="hidden" {...field} />}
            />

            {/* Amount Input */}
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between mb-2">
                    <FormLabel className="text-sm font-medium">
                      Amount to Deposit (GHS)
                    </FormLabel>
                    {hasMultipleBanks && (
                      <Dialog
                        open={isBankDialogOpen}
                        onOpenChange={setIsBankDialogOpen}
                      >
                        <DialogTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
                          >
                            <Banknote className="size-3.5" />
                            Change Bank
                            <ChevronRight className="size-3.5" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Select Bank Account</DialogTitle>
                            <DialogDescription>
                              Choose a preferred bank account for your deposit
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-2 mt-4">
                            {bankAccounts.map((account) => (
                              <button
                                key={account.bankCode}
                                type="button"
                                onClick={() => handleBankSelect(account)}
                                className={`w-full text-left p-4 rounded-lg border-2 transition-all hover:border-primary/50 ${
                                  selectedBankAccount?.bankCode ===
                                  account.bankCode
                                    ? "border-primary bg-primary/5"
                                    : "border-border bg-card hover:bg-muted/50"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <Building2 className="size-4 text-primary" />
                                      <h4 className="font-semibold text-sm">
                                        {account.bankName}
                                      </h4>
                                      {account.isActive && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs"
                                        >
                                          Active
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      Bank Code: {account.bankCode}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {account.accountName}
                                    </p>
                                  </div>
                                  {selectedBankAccount?.bankCode ===
                                    account.bankCode && (
                                    <CheckCircle className="size-5 text-primary flex-shrink-0 ml-2" />
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.01"
                      min={minAmount}
                      className="text-base h-11"
                      {...field}
                      onChange={(e) =>
                        field.onChange(parseFloat(e.target.value) || 0)
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Reference Number Input */}
            <FormField
              control={form.control}
              name="referenceNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    Reference Number <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      placeholder="Enter your bank transfer reference number"
                      className="text-base h-11"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                  <p className="text-xs text-muted-foreground">
                    Enter the reference number from your bank transfer receipt
                  </p>
                </FormItem>
              )}
            />

            <Separator className="my-4" />

            {/* Transaction Summary */}
            <div className="space-y-3">
              <h4 className="text-base font-semibold">Transaction Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal (GHS)</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(watchedAmount || 0, { currency: "GHS" })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Processing Fee</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(estimatedFee, { currency: "GHS" })}
                  </span>
                </div>
                <Separator className="my-2" />
                <div className="flex items-center justify-between pt-1">
                  <span className="font-semibold">Total (GHS)</span>
                  <span className="font-bold tabular-nums text-xl text-primary">
                    {formatCurrency(totalAmount, { currency: "GHS" })}
                  </span>
                </div>
              </div>
            </div>

            {/* Validation Messages */}
            {watchedAmount > 0 && watchedAmount < minAmount && (
              <Alert variant="destructive" className="py-2.5">
                <AlertCircle className="size-3.5" />
                <AlertDescription className="text-xs">
                  Minimum deposit amount is{" "}
                  {formatCurrency(minAmount, {
                    currency: "GHS",
                  })}
                </AlertDescription>
              </Alert>
            )}

            {!isKYCVerified && (
              <Alert variant="destructive" className="py-2.5">
                <AlertCircle className="size-3.5" />
                <AlertDescription className="text-xs">
                  KYC verification required. Please complete your identity
                  verification to deposit funds.
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full h-11 text-sm font-semibold"
              disabled={
                !selectedBankAccount ||
                !isAmountValid ||
                !isKYCVerified ||
                isLoading
              }
            >
              {isLoading ? "Processing Deposit..." : "Initiate Deposit"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
