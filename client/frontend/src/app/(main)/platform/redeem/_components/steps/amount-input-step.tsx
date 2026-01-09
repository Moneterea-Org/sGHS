"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Coins, AlertCircle, CheckCircle2 } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import { redeemAmountSchema } from "../schema";
import { BalanceDisplay } from "../shared/balance-display";
import { FeeCalculator } from "../shared/fee-calculator";
import type { Chain } from "@/services/wallet.service";
import type { FeeCalculation } from "../hooks/use-redeem-flow";

interface AmountInputStepProps {
  selectedChain: Chain | null;
  availableBalance: number;
  amount: number;
  fees: FeeCalculation | null;
  onAmountChange: (amount: number) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function AmountInputStep({
  selectedChain,
  availableBalance,
  amount: initialAmount,
  fees,
  onAmountChange,
  onBack,
  onContinue,
}: AmountInputStepProps) {
  const [quickAmounts] = useState([0.25, 0.5, 0.75, 1.0]);

  const form = useForm<{ amount: number }>({
    resolver: zodResolver(redeemAmountSchema),
    defaultValues: {
      amount: initialAmount,
    },
  });

  const watchedAmount = form.watch("amount") || 0;

  const handleQuickAmount = (percentage: number) => {
    const calculatedAmount = availableBalance * percentage;
    const roundedAmount = Math.floor(calculatedAmount * 100) / 100; // Round down to 2 decimals
    form.setValue("amount", roundedAmount);
    onAmountChange(roundedAmount);
  };

  const handleMaxAmount = () => {
    const maxAmount = Math.floor(availableBalance * 100) / 100;
    form.setValue("amount", maxAmount);
    onAmountChange(maxAmount);
  };

  const handleSubmit = (data: { amount: number }) => {
    if (data.amount > availableBalance) {
      toast.error("Insufficient balance", {
        description: `You can only redeem up to ${formatCurrency(availableBalance, { currency: "sGHS" })} on this chain.`,
      });
      return;
    }

    if (data.amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    onAmountChange(data.amount);
    onContinue();
  };

  // Sync form value with external amount
  if (initialAmount !== watchedAmount && initialAmount > 0) {
    form.setValue("amount", initialAmount);
  }

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <Coins className="h-6 w-6 text-primary" />
              Enter Amount to Redeem
            </CardTitle>
            <CardDescription>
              {selectedChain && (
                <>Redeem from <strong>{selectedChain.name}</strong> network</>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Available Balance */}
        <BalanceDisplay
          balance={availableBalance}
          label={`Available Balance on ${selectedChain?.name || "Selected Chain"}`}
          currency="sGHS"
          className="bg-muted/50 border-border/50"
        />

        <Separator />

        {/* Amount Input Form */}
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount to Redeem</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={availableBalance}
                        placeholder="0.00"
                        className="text-lg font-medium pr-20"
                        {...field}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          field.onChange(value);
                          onAmountChange(value);
                        }}
                        value={field.value || ""}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground">sGHS</span>
                        {availableBalance > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleMaxAmount}
                            className="h-6 px-2 text-xs"
                          >
                            Max
                          </Button>
                        )}
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage />
                  {watchedAmount > availableBalance && (
                    <Alert variant="destructive" className="mt-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Amount exceeds available balance. Maximum: {formatCurrency(availableBalance, { currency: "sGHS" })}
                      </AlertDescription>
                    </Alert>
                  )}
                </FormItem>
              )}
            />

            {/* Quick Amount Buttons */}
            {availableBalance > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Quick Select</p>
                <div className="grid grid-cols-4 gap-2">
                  {quickAmounts.map((percentage) => {
                    const amount = Math.floor(availableBalance * percentage * 100) / 100;
                    return (
                      <Button
                        key={percentage}
                        type="button"
                        variant="outline"
                        onClick={() => handleQuickAmount(percentage)}
                        className="text-xs"
                        disabled={amount <= 0}
                      >
                        {percentage === 1.0 ? "Max" : `${percentage * 100}%`}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Fee Calculator */}
            {watchedAmount > 0 && fees && (
              <FeeCalculator fees={fees} amount={watchedAmount} />
            )}

            <Separator />

            {/* Info Alert */}
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription className="text-sm">
                <strong>Redeem Process:</strong> You'll send sGHS to a burn address, and receive GHS in your selected fiat account within 2-48 hours.
              </AlertDescription>
            </Alert>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={!watchedAmount || watchedAmount <= 0 || watchedAmount > availableBalance}
            >
              Continue
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

