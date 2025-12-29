"use client";

import React, { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowUpRight,
  AlertCircle,
  CheckCircle,
  Building2,
  Smartphone,
  Banknote,
} from "lucide-react";
import { useForm } from "react-hook-form";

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
  WithdrawalFormSchema,
  type WithdrawalFormData,
  type WithdrawalMethodType,
  type UserInfo,
} from "./schema";

interface WithdrawalFormProps {
  selectedMethod: WithdrawalMethodType | null;
  userInfo: UserInfo;
  onSubmit: (data: WithdrawalFormData) => void;
  isLoading?: boolean;
}

const getMethodIcon = (methodId: string) => {
  switch (methodId) {
    case "bank_transfer":
      return <Building2 className="size-5" />;
    case "mobile_money":
      return <Smartphone className="size-5" />;
    // case "cash_pickup":
    //   return <Banknote className="size-5" />;
    default:
      return <Building2 className="size-5" />;
  }
};

export function WithdrawalForm({
  selectedMethod,
  userInfo,
  onSubmit,
  isLoading = false,
}: WithdrawalFormProps) {
  const [estimatedFee, setEstimatedFee] = useState(0);
  const [ghsToReceive, setGhsToReceive] = useState(0);

  const form = useForm<WithdrawalFormData>({
    resolver: zodResolver(WithdrawalFormSchema),
    defaultValues: {
      method: "bank_transfer",
      provider: "",
      amount: 0,
      currency: "sGHS",
      sourceOfFunds: "",
      purpose: "",
      bankAccount: "",
      mobileNumber: "",
      location: "",
    },
  });

  const watchedAmount = form.watch("amount");
  const watchedMethod = form.watch("method");

  // Calculate fees and GHS to receive
  React.useEffect(() => {
    if (selectedMethod && watchedAmount > 0) {
      const fee = selectedMethod.fee;
      setEstimatedFee(fee);
      setGhsToReceive(watchedAmount - fee);
    }
  }, [watchedAmount, selectedMethod]);

  const handleSubmit = (data: WithdrawalFormData) => {
    onSubmit(data);
  };

  const isAmountValid =
    watchedAmount > 0 &&
    watchedAmount <= userInfo.remainingDailyLimit &&
    watchedAmount <= userInfo.sghsBalance;
  const isKYCVerified = userInfo.kycStatus === "verified";

  if (!selectedMethod) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="size-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Select a Withdrawal Method
            </h3>
            <p className="text-muted-foreground">
              Choose a withdrawal method to continue with your sGHS withdrawal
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
          <ArrowUpRight className="size-5" />
          Withdraw sGHS
        </CardTitle>
        <CardDescription>
          Convert sGHS tokens to Ghana Cedis using{" "}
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
            {/* Provider, Amount, and Method-specific fields in one row */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Provider Selection */}
              <FormField
                control={form.control}
                name="provider"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Provider</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select provider" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {selectedMethod.banks?.map((bank) => (
                          <SelectItem key={bank.code} value={bank.name}>
                            {bank.name}
                          </SelectItem>
                        ))}
                        {selectedMethod.providers?.map((provider) => (
                          <SelectItem key={provider.code} value={provider.name}>
                            {provider.name}
                          </SelectItem>
                        ))}
                        {selectedMethod.locations?.map((location) => (
                          <SelectItem key={location.name} value={location.name}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Amount */}
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (sGHS)</FormLabel>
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

              {/* Method-specific fields */}
              {selectedMethod.id === "bank_transfer" && (
                <FormField
                  control={form.control}
                  name="bankAccount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bank Account Number</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter your bank account number"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {selectedMethod.id === "mobile_money" && (
                <FormField
                  control={form.control}
                  name="mobileNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mobile Number</FormLabel>
                      <FormControl>
                        <Input placeholder="+233 XX XXX XXXX" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {selectedMethod.id === "cash_pickup" && (
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pickup Location</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter pickup location" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Compliance Fields */}
            <Separator />
            <h4 className="text-sm font-medium">Compliance Information</h4>

            <FormField
              control={form.control}
              name="sourceOfFunds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Source of Funds</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select source of funds" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="salary">Salary</SelectItem>
                        <SelectItem value="business">
                          Business Income
                        </SelectItem>
                        <SelectItem value="investment">
                          Investment Returns
                        </SelectItem>
                        <SelectItem value="inheritance">Inheritance</SelectItem>
                        <SelectItem value="gift">Gift</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Purpose of Withdrawal</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the purpose of this withdrawal..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            {/* Transaction Summary */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Transaction Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Amount to Withdraw
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(watchedAmount || 0, { currency: "GHS" })}{" "}
                    sGHS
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
                  <span className="font-medium">GHS to Receive</span>
                  <span className="font-bold tabular-nums text-green-600">
                    {formatCurrency(ghsToReceive, { currency: "GHS" })}
                  </span>
                </div>
              </div>
            </div>

            {/* User Limits Info */}
            <Alert>
              <CheckCircle className="size-4" />
              <AlertDescription>
                sGHS Balance:{" "}
                {formatCurrency(userInfo.sghsBalance, { currency: "GHS" })} sGHS
                <br />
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

            {watchedAmount > userInfo.sghsBalance && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>
                  Insufficient sGHS balance. You have{" "}
                  {formatCurrency(userInfo.sghsBalance, { currency: "GHS" })}{" "}
                  sGHS available.
                </AlertDescription>
              </Alert>
            )}

            {!isKYCVerified && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>
                  KYC verification required. Please complete your identity
                  verification to withdraw funds.
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={!isAmountValid || !isKYCVerified || isLoading}
            >
              {isLoading ? "Processing Withdrawal..." : "Initiate Withdrawal"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
