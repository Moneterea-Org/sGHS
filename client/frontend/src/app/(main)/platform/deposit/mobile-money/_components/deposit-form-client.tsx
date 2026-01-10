"use client";

import React, { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Smartphone,
  Copy,
  Check,
  CheckCircle,
  AlertCircle,
  Banknote,
  ChevronRight,
  Building2,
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
  type MobileMoneyPlatformAccount,
  type PlatformAccount,
} from "./schema";

interface DepositFormClientProps {
  selectedMethod: DepositMethodType | null;
  userInfo: UserInfo;
  onSubmit: (data: DepositFormData) => void | Promise<void>;
  isLoading?: boolean;
  defaultMobileMoneyAccount?: MobileMoneyPlatformAccount | null;
}

export function DepositFormClient({
  selectedMethod,
  userInfo,
  onSubmit,
  isLoading = false,
  defaultMobileMoneyAccount,
}: DepositFormClientProps) {
  const [estimatedFee, setEstimatedFee] = useState(0);
  const [, setSghsToReceive] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedMobileMoneyAccount, setSelectedMobileMoneyAccount] = useState<MobileMoneyPlatformAccount | null>(
    defaultMobileMoneyAccount || null
  );
  const [isMobileMoneyDialogOpen, setIsMobileMoneyDialogOpen] = useState(false);

  const form = useForm<DepositFormData>({
    resolver: zodResolver(DepositFormSchema),
    defaultValues: {
      method: "MOBILE_MONEY",
      provider: "",
      amount: 0,
      currency: "GHS",
      sourceOfFunds: "",
      purpose: "",
      referenceNumber: "",
    },
  });

  const watchedAmount = form.watch("amount");

  // Get all mobile money accounts - memoized to prevent dependency array issues
  const mobileMoneyAccounts = React.useMemo(() => {
    const accounts = (selectedMethod?.platformAccounts?.filter(
      (account) => "phoneNumber" in account
    ) as MobileMoneyPlatformAccount[]) || [];
    console.log("mobileMoneyAccounts computed:", accounts);
    console.log("selectedMethod.platformAccounts:", selectedMethod?.platformAccounts);
    return accounts;
  }, [selectedMethod?.platformAccounts]);

  // Set default mobile money account on mount or when mobile money accounts change
  // Only run if no default was provided from props
  React.useEffect(() => {
    if (defaultMobileMoneyAccount) {
      // If default is provided, ensure it's still in the list
      if (
        mobileMoneyAccounts.length > 0 &&
        mobileMoneyAccounts.some((acc) => acc.providerCode === defaultMobileMoneyAccount.providerCode)
      ) {
        setSelectedMobileMoneyAccount(defaultMobileMoneyAccount);
        // Auto-set provider in form
        form.setValue("provider", defaultMobileMoneyAccount.providerCode);
      } else if (mobileMoneyAccounts.length > 0) {
        setSelectedMobileMoneyAccount(mobileMoneyAccounts[0]);
        // Auto-set provider in form
        form.setValue("provider", mobileMoneyAccounts[0].providerCode);
      }
      return;
    }

    // Only set default if no default was provided
    if (mobileMoneyAccounts.length > 0) {
      // Reset selection if no selection exists or current selection is not in the new list
      if (
        !selectedMobileMoneyAccount ||
        !mobileMoneyAccounts.some((acc) => acc.providerCode === selectedMobileMoneyAccount.providerCode)
      ) {
        const firstAccount = mobileMoneyAccounts[0];
        setSelectedMobileMoneyAccount(firstAccount);
        // Auto-set provider in form
        form.setValue("provider", firstAccount.providerCode);
      }
    } else if (selectedMobileMoneyAccount) {
      setSelectedMobileMoneyAccount(null);
      form.setValue("provider", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileMoneyAccounts, defaultMobileMoneyAccount]); // Include defaultMobileMoneyAccount in deps

  // Auto-set provider when selectedMobileMoneyAccount changes
  React.useEffect(() => {
    if (selectedMobileMoneyAccount?.providerCode) {
      console.log("Setting provider to:", selectedMobileMoneyAccount.providerCode);
      form.setValue("provider", selectedMobileMoneyAccount.providerCode, {
        shouldValidate: true,
        shouldDirty: true,
      });
    } else {
      console.warn("No provider code found in selectedMobileMoneyAccount:", selectedMobileMoneyAccount);
      form.setValue("provider", "", {
        shouldValidate: false,
      });
    }
  }, [selectedMobileMoneyAccount?.providerCode, form]);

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
    console.log("selectedMobileMoneyAccount:", selectedMobileMoneyAccount);
    console.log("Current provider in form data:", data.provider);

    // Ensure provider is set from selectedMobileMoneyAccount before submission
    const provider = selectedMobileMoneyAccount?.providerCode || data.provider;
    console.log("Resolved provider:", provider);

    if (!provider) {
      console.error("No provider found! selectedMobileMoneyAccount:", selectedMobileMoneyAccount);
      toast.error("Please select a mobile money provider", {
        description: "No mobile money account is currently selected. Please select one from the list above.",
      });
      form.setError("provider", {
        type: "manual",
        message: "Provider is required - please select a mobile money account",
      });
      return;
    }

    // Update form value if it's not set or different - do this BEFORE validation
    if (data.provider !== provider) {
      console.log("Updating provider from", data.provider, "to", provider);
      form.setValue("provider", provider, {
        shouldValidate: true,
        shouldDirty: true,
      });
      // Update data object
      data.provider = provider;
    }

    console.log("Final form data before submission:", data);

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

  const handleMobileMoneySelect = (account: MobileMoneyPlatformAccount) => {
    setSelectedMobileMoneyAccount(account);
    // Set provider in form when mobile money account is manually selected
    form.setValue("provider", account.providerCode);
    setIsMobileMoneyDialogOpen(false);
    toast.success("Mobile money account selected", {
      description: `${account.providerName} has been selected for your deposit`,
    });
  };

  // For mobile money, no daily/monthly limits - only check min/max from method
  const isAmountValid =
    watchedAmount > 0 &&
    watchedAmount >= (selectedMethod?.minAmount || 0) &&
    watchedAmount <= (selectedMethod?.maxAmount || Infinity);
  const isKYCVerified = userInfo.kycStatus === "verified";

  if (!selectedMethod) {
    return null;
  }

  const hasMultipleMobileMoneyAccounts = mobileMoneyAccounts.length > 1;
  console.log("hasMultipleMobileMoneyAccounts:", hasMultipleMobileMoneyAccounts, "mobileMoneyAccounts.length:", mobileMoneyAccounts.length);

  return (
    <Card className="w-full border-none shadow-lg">
      <CardHeader className="text-center pb-4 pt-6">
        <div className="flex items-center justify-center mb-3">
          <div className="rounded-full bg-primary/10 p-3">
            <Smartphone className="size-7 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl font-light tracking-tight">
          Add Funds via Mobile Money
        </CardTitle>
        <CardDescription className="text-sm mt-1.5 text-muted-foreground">
          Transfer Ghana Cedis to your sGHS wallet through our secure mobile money account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-6 pb-6">
        {/* Mobile Money Account Details */}
        {selectedMobileMoneyAccount && "phoneNumber" in selectedMobileMoneyAccount && (
          <div className="space-y-3">
            <div className="text-center mb-3">
              <h3 className="text-lg font-semibold mb-1">Platform Mobile Money Account</h3>
              <p className="text-xs text-muted-foreground">
                Transfer the exact amount to our platform mobile money account. Copy the details below.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-border bg-gradient-to-br from-primary/5 via-muted/30 to-muted/10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-base">
                    {selectedMobileMoneyAccount.providerName}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Provider Code: {selectedMobileMoneyAccount.providerCode}
                  </p>
                </div>
                {/* <Badge variant="outline" className="text-xs">
                  {selectedMobileMoneyAccount.isActive ? "Active" : "Inactive"}
                </Badge> */}
              </div>

              <Separator className="my-3" />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground text-sm font-medium">
                    Account Name
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold">
                      {selectedMobileMoneyAccount.accountName}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={() =>
                        copyToClipboard(
                          selectedMobileMoneyAccount.accountName,
                          `Account Name-${selectedMobileMoneyAccount.providerCode}`,
                        )
                      }
                    >
                      {copiedField ===
                        `Account Name-${selectedMobileMoneyAccount.providerCode}` ? (
                        <Check className="size-3.5 text-green-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground text-sm font-medium">
                    Phone Number
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold">
                      {selectedMobileMoneyAccount.phoneNumber}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={() =>
                        copyToClipboard(
                          selectedMobileMoneyAccount.phoneNumber,
                          `Phone Number-${selectedMobileMoneyAccount.providerCode}`,
                        )
                      }
                    >
                      {copiedField ===
                        `Phone Number-${selectedMobileMoneyAccount.providerCode}` ? (
                        <Check className="size-3.5 text-green-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              // CRITICAL: Ensure provider is set BEFORE validation runs
              const currentProvider = form.getValues("provider");
              const providerFromAccount = selectedMobileMoneyAccount?.providerCode;

              console.log("Form submission intercepted");
              console.log("Current provider in form:", currentProvider);
              console.log("Provider from selectedMobileMoneyAccount:", providerFromAccount);

              // If provider is missing but we have a selected account, set it NOW
              if (!currentProvider && providerFromAccount) {
                console.log("Setting provider synchronously before validation:", providerFromAccount);
                form.setValue("provider", providerFromAccount, {
                  shouldValidate: true,
                  shouldDirty: true,
                });
                // Trigger validation for this field
                await form.trigger("provider");
              }

              // Now proceed with normal form submission
              form.handleSubmit(handleSubmit, handleFormError)(e);
            }}
            className="space-y-4"
          >
            {/* Hidden provider field - automatically set from selectedMobileMoneyAccount */}
            <FormField
              control={form.control}
              name="provider"
              render={({ field }) => (
                <input type="hidden" {...field} />
              )}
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
                    {hasMultipleMobileMoneyAccounts && (
                      <Dialog open={isMobileMoneyDialogOpen} onOpenChange={setIsMobileMoneyDialogOpen}>
                        <DialogTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
                          >
                            <Smartphone className="size-3.5" />
                            Change Provider
                            <ChevronRight className="size-3.5" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Select Mobile Money Provider</DialogTitle>
                            <DialogDescription>
                              Choose a preferred mobile money provider for your deposit
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-2 mt-4">
                            {mobileMoneyAccounts.map((account) => (
                              <button
                                key={account.providerCode}
                                type="button"
                                onClick={() => handleMobileMoneySelect(account)}
                                className={`w-full text-left p-4 rounded-lg border-2 transition-all hover:border-primary/50 ${selectedMobileMoneyAccount?.providerCode === account.providerCode
                                  ? "border-primary bg-primary/5"
                                  : "border-border bg-card hover:bg-muted/50"
                                  }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <Smartphone className="size-4 text-primary" />
                                      <h4 className="font-semibold text-sm">
                                        {account.providerName}
                                      </h4>
                                      {/* {account.isActive && (
                                        <Badge variant="outline" className="text-xs">
                                          Active
                                        </Badge>
                                      )} */}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      Provider Code: {account.providerCode}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {account.accountName} • {account.phoneNumber}
                                    </p>
                                  </div>
                                  {selectedMobileMoneyAccount?.providerCode === account.providerCode && (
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
                      min={selectedMethod.minAmount}
                      max={selectedMethod.maxAmount}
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
                      placeholder="Enter your mobile money transfer reference number"
                      className="text-base h-11"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                  <p className="text-xs text-muted-foreground">
                    Enter the reference number from your mobile money transfer receipt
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
                  <span className="text-muted-foreground">
                    Subtotal (GHS)
                  </span>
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
            {watchedAmount > 0 && watchedAmount < (selectedMethod?.minAmount || 0) && (
              <Alert variant="destructive" className="py-2.5">
                <AlertCircle className="size-3.5" />
                <AlertDescription className="text-xs">
                  Minimum deposit amount is{" "}
                  {formatCurrency(selectedMethod?.minAmount || 0, { currency: "GHS" })}
                </AlertDescription>
              </Alert>
            )}

            {watchedAmount > (selectedMethod?.maxAmount || Infinity) && (
              <Alert variant="destructive" className="py-2.5">
                <AlertCircle className="size-3.5" />
                <AlertDescription className="text-xs">
                  Maximum deposit amount is{" "}
                  {formatCurrency(selectedMethod?.maxAmount || 0, { currency: "GHS" })}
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
              disabled={!isAmountValid || !isKYCVerified || isLoading}
            >
              {isLoading ? "Processing Deposit..." : "Initiate Deposit"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

