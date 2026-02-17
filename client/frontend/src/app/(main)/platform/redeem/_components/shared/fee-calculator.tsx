"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import type { FeeCalculation } from "../hooks/use-redeem-flow";

interface FeeCalculatorProps {
  fees: FeeCalculation | null;
  amount: number;
  className?: string;
}

export function FeeCalculator({ fees, amount, className }: FeeCalculatorProps) {
  if (!fees || amount <= 0) return null;

  return (
    <div className={className}>
      <Alert className="bg-primary/5 border-primary/20">
        <AlertDescription className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Amount to Redeem</span>
            <span className="font-semibold">
              {formatCurrency(fees.amount, { currency: "sGHS" })}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Processing Fee ({(fees.processingFeeRate * 100).toFixed(1)}%)
            </span>
            <span className="font-semibold text-destructive">
              -{formatCurrency(fees.processingFee, { currency: fees.currency })}
            </span>
          </div>
          <div className="border-t border-border/50 pt-2 mt-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">You'll Receive</span>
              <span className="text-lg font-bold text-primary tabular-nums">
                {formatCurrency(fees.fiatAmount, { currency: fees.currency })}
              </span>
            </div>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}

