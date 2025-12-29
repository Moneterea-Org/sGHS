"use client";

import React, { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send, User, Wallet, AlertCircle, CheckCircle } from "lucide-react";
import { useForm } from "react-hook-form";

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

import { SendFormSchema, type SendFormData, type WalletInfo } from "./schema";

interface SendFormProps {
  walletInfo: WalletInfo;
  onSubmit: (data: SendFormData) => void;
  isLoading?: boolean;
}

export function SendForm({
  walletInfo,
  onSubmit,
  isLoading = false,
}: SendFormProps) {
  const [estimatedFee, setEstimatedFee] = useState(0.5);
  const [totalAmount, setTotalAmount] = useState(0);

  const form = useForm<SendFormData>({
    resolver: zodResolver(SendFormSchema),
    defaultValues: {
      recipient: "",
      recipientName: "",
      amount: 0,
      currency: "GHS",
      memo: "",
      networkFee: 0.5,
    },
  });

  const watchedAmount = form.watch("amount");
  const watchedCurrency = form.watch("currency");

  // Calculate total amount including fees
  React.useEffect(() => {
    const amount = watchedAmount || 0;
    const fee = estimatedFee;
    setTotalAmount(amount + fee);
  }, [watchedAmount, estimatedFee]);

  const handleSubmit = (data: SendFormData) => {
    onSubmit(data);
  };

  const isAmountValid =
    watchedAmount > 0 && watchedAmount <= walletInfo.remainingDailyLimit;
  const isRecipientValid = form.watch("recipient").length >= 42;

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="size-5" />
          Send sGHS
        </CardTitle>
        <CardDescription>
          Send sGHS to any wallet address. Fast, secure, and
          low-cost transactions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="recipient"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recipient Address</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Wallet className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="0x..."
                          className="pl-10"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recipientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recipient Name</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="Enter recipient name"
                          className="pl-10"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        max={walletInfo.remainingDailyLimit}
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
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="GHS">GHS</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="memo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Memo (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add a note for this transaction..."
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
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(watchedAmount || 0, {
                      currency: watchedCurrency,
                    })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Network Fee</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(estimatedFee, { currency: "GHS" })}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="font-medium">Total</span>
                  <span className="font-bold tabular-nums">
                    {formatCurrency(totalAmount, { currency: watchedCurrency })}
                  </span>
                </div>
              </div>
            </div>

            {/* Wallet Balance Info */}
            <Alert>
              <CheckCircle className="size-4" />
              <AlertDescription>
                Available Balance:{" "}
                {formatCurrency(walletInfo.balance, {
                  currency: walletInfo.currency,
                })}
                <br />
                Daily Limit Remaining:{" "}
                {formatCurrency(walletInfo.remainingDailyLimit, {
                  currency: walletInfo.currency,
                })}
              </AlertDescription>
            </Alert>

            {/* Validation Messages */}
            {watchedAmount > walletInfo.remainingDailyLimit && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>
                  Amount exceeds your daily limit of{" "}
                  {formatCurrency(walletInfo.dailyLimit, {
                    currency: walletInfo.currency,
                  })}
                </AlertDescription>
              </Alert>
            )}

            {watchedAmount > walletInfo.balance && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>
                  Insufficient balance. You have{" "}
                  {formatCurrency(walletInfo.balance, {
                    currency: walletInfo.currency,
                  })}{" "}
                  available.
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={!isAmountValid || !isRecipientValid || isLoading}
            >
              {isLoading ? "Sending..." : "Send sGHS"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
