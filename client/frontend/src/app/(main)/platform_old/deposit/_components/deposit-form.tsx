"use client";

import React, { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownLeft,
  AlertCircle,
  CheckCircle,
  Building2,
  Smartphone,
  Banknote,
  Copy,
  Check,
  Upload,
  FileText,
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";

import {
  DepositFormSchema,
  type DepositFormData,
  type DepositMethodType,
  type UserInfo,
  type PlatformAccount,
  type MobileMoneyPlatformAccount,
} from "./schema";

interface DepositFormProps {
  selectedMethod: DepositMethodType | null;
  userInfo: UserInfo;
  onSubmit: (data: DepositFormData) => void;
  isLoading?: boolean;
}

const getMethodIcon = (methodId: string) => {
  switch (methodId) {
    case "bank_transfer":
      return <Building2 className="size-5" />;
    case "mobile_money":
      return <Smartphone className="size-5" />;
    case "cash_deposit":
      return <Banknote className="size-5" />;
    default:
      return <Building2 className="size-5" />;
  }
};

export function DepositForm({
  selectedMethod,
  userInfo,
  onSubmit,
  isLoading = false,
}: DepositFormProps) {
  const [estimatedFee, setEstimatedFee] = useState(0);
  const [sghsToReceive, setSghsToReceive] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [uploadedReceipt, setUploadedReceipt] = useState<File | null>(null);

  const form = useForm<DepositFormData>({
    resolver: zodResolver(DepositFormSchema),
    defaultValues: {
      method: "bank_transfer",
      provider: "",
      amount: 0,
      currency: "GHS",
      sourceOfFunds: "",
      purpose: "",
    },
  });

  const watchedAmount = form.watch("amount");

  // Calculate fees and sGHS to receive
  React.useEffect(() => {
    if (selectedMethod && watchedAmount > 0) {
      const fee = selectedMethod.fee;
      setEstimatedFee(fee);
      setSghsToReceive(watchedAmount - fee);
    }
  }, [watchedAmount, selectedMethod]);

  const handleSubmit = (data: DepositFormData) => {
    onSubmit(data);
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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/jpg",
        "application/pdf",
      ];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Invalid file type", {
          description: "Please upload a JPEG, PNG, or PDF file",
        });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File too large", {
          description: "Please upload a file smaller than 5MB",
        });
        return;
      }

      setUploadedReceipt(file);

      // Provide method-specific success message
      const receiptType =
        selectedMethod?.id === "mobile_money"
          ? "Mobile money confirmation"
          : "Receipt";
      toast.success(`${receiptType} uploaded`, {
        description: `${file.name} uploaded successfully`,
      });
    }
  };

  const isAmountValid =
    watchedAmount > 0 && watchedAmount <= userInfo.remainingDailyLimit;
  const isKYCVerified = userInfo.kycStatus === "verified";

  if (!selectedMethod) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="size-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Select a Deposit Method
            </h3>
            <p className="text-muted-foreground">
              Choose a deposit method to continue with your sGHS deposit
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowDownLeft className="size-5" />
          Deposit sGHS
        </CardTitle>
        <CardDescription>
          Convert Ghana Cedis to sGHS tokens using{" "}
          {selectedMethod.name.toLowerCase()}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Selected Method Info */}
        <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/50">
          {getMethodIcon(selectedMethod.id)}
          <div className="flex-1">
            <h4 className="font-medium">{selectedMethod.name}</h4>
            <p className="text-sm text-muted-foreground">
              {selectedMethod.description}
            </p>
          </div>
          <Badge variant="outline">{selectedMethod.processingTime}</Badge>
        </div>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            {/* Bank Transfer - Platform Account Details */}
            {selectedMethod.id === "bank_transfer" && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg">
                  <h4 className="font-medium mb-3">
                    Transfer to sGHS Platform Account
                  </h4>
                  <p className="text-sm mb-4">
                    Transfer the exact amount to one of our platform accounts
                    below. Include your reference number in the transfer
                    description.
                  </p>

                  <div className="space-y-3">
                    {selectedMethod.platformAccounts?.map((account) => {
                      // Type guard to check if it's a bank account
                      if ("bankCode" in account) {
                        return (
                          <div
                            key={account.bankCode}
                            className="p-3 rounded border"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-medium">
                                {account.bankName}
                              </h5>
                              <Badge variant="outline" className="text-xs">
                                {account.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 gap-2 text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Account Name:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">
                                    {account.accountName}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        account.accountName,
                                        `Account Name-${account.bankCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Account Name-${account.bankCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Account Number:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">
                                    {account.accountNumber}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        account.accountNumber,
                                        `Account Number-${account.bankCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Account Number-${account.bankCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Branch Code:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">
                                    {account.branchCode}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        account.branchCode,
                                        `Branch Code-${account.bankCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Branch Code-${account.bankCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Money - Platform Account Details */}
            {selectedMethod.id === "mobile_money" && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg">
                  <h4 className="font-medium mb-3">
                    Transfer to sGHS Platform Mobile Money
                  </h4>
                  <p className="text-sm mb-4">
                    Send money to one of our platform mobile money accounts
                    below. Include your reference number in the transfer
                    description. After sending, you'll receive a confirmation
                    SMS - please screenshot this for upload.
                  </p>

                  <div className="space-y-3">
                    {selectedMethod.platformAccounts?.map((account) => {
                      // Type guard to check if it's a mobile money account
                      if ("providerCode" in account) {
                        return (
                          <div
                            key={account.providerCode}
                            className="p-3 rounded border"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-medium">
                                {account.providerName}
                              </h5>
                              <Badge variant="outline" className="text-xs">
                                {account.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 gap-2 text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Account Name:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">
                                    {account.accountName}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        account.accountName,
                                        `Account Name-${account.providerCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Account Name-${account.providerCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Phone Number:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">
                                    {account.phoneNumber}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        account.phoneNumber,
                                        `Phone Number-${account.providerCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Phone Number-${account.providerCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Cash Deposit - Platform Locations */}
            {selectedMethod.id === "cash_deposit" && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg">
                  <h4 className="font-medium mb-3">
                    Visit sGHS Platform Locations
                  </h4>
                  <p className="text-sm mb-4">
                    Visit one of our authorized partner locations below to make
                    your cash deposit. Bring your ID and the exact amount.
                  </p>

                  <div className="space-y-3">
                    {selectedMethod.platformAccounts?.map((location) => {
                      // Type guard to check if it's a cash location
                      if ("locationCode" in location) {
                        return (
                          <div
                            key={location.locationCode}
                            className="p-3 rounded border"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-medium">
                                {location.locationName}
                              </h5>
                              <Badge variant="outline" className="text-xs">
                                {location.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 gap-2 text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Address:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-right">
                                    {location.address}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        location.address,
                                        `Address-${location.locationCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Address-${location.locationCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Contact:
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">
                                    {location.contactNumber}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      copyToClipboard(
                                        location.contactNumber,
                                        `Contact-${location.locationCode}`,
                                      )
                                    }
                                  >
                                    {copiedField ===
                                    `Contact-${location.locationCode}` ? (
                                      <Check className="size-3 text-green-600" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                  Hours:
                                </span>
                                <span className="font-medium">
                                  {location.hours}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Amount and Method-specific fields */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Amount */}
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (GHS)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        min={selectedMethod.minAmount}
                        max={selectedMethod.maxAmount}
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

              {/* Method-specific fields - None needed since we show platform accounts/locations */}
            </div>

            <Separator />

            {/* Transaction Summary */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Transaction Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Amount to Deposit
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
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="font-medium">sGHS to Receive</span>
                  <span className="font-bold tabular-nums text-green-600">
                    {formatCurrency(sghsToReceive, { currency: "GHS" })} sGHS
                  </span>
                </div>
              </div>
            </div>

            {/* User Limits Info */}
            <Alert>
              <CheckCircle className="size-4" />
              <AlertDescription>
                Daily Limit Remaining:{" "}
                {formatCurrency(userInfo.remainingDailyLimit, {
                  currency: "GHS",
                })}
                <br />
                Monthly Limit Remaining:{" "}
                {formatCurrency(userInfo.remainingMonthlyLimit, {
                  currency: "GHS",
                })}
              </AlertDescription>
            </Alert>

            {/* Validation Messages */}
            {watchedAmount > userInfo.remainingDailyLimit && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>
                  Amount exceeds your daily limit of{" "}
                  {formatCurrency(userInfo.dailyLimit, { currency: "GHS" })}
                </AlertDescription>
              </Alert>
            )}

            {!isKYCVerified && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>
                  KYC verification required. Please complete your identity
                  verification to deposit funds.
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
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
