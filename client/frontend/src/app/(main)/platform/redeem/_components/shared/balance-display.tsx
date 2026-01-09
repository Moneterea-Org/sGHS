"use client";

import { Coins } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

interface BalanceDisplayProps {
  balance: number;
  label?: string;
  currency?: string;
  className?: string;
}

export function BalanceDisplay({
  balance,
  label = "Available Balance",
  currency = "sGHS",
  className,
}: BalanceDisplayProps) {
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-1">{label}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatCurrency(balance, { currency })}
            </p>
          </div>
          <Coins className="h-8 w-8 text-muted-foreground" />
        </div>
      </CardContent>
    </Card>
  );
}

