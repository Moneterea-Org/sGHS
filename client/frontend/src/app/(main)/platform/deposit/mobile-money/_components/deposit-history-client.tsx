"use client";

import { formatDistanceToNow } from "date-fns";
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  ExternalLink,
  Building2,
  Smartphone,
  Banknote,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

import { type Deposit, TransactionStatus } from "./schema";

interface DepositHistoryClientProps {
  deposits: Deposit[];
}

const getStatusIcon = (status: TransactionStatus) => {
  switch (status) {
    case "completed":
      return <CheckCircle className="size-4 text-primary/80" />;
    case "pending":
      return <Clock className="size-4 text-primary" />;
    case "processing":
      return <Clock className="size-4 text-primary" />;
    case "failed":
      return <XCircle className="size-4 text-red-500" />;
    case "cancelled":
      return <AlertCircle className="size-4 text-gray-500" />;
    default:
      return <Clock className="size-4 text-gray-500" />;
  }
};

const getStatusColor = (status: TransactionStatus) => {
  switch (status) {
    case "completed":
      return "bg-primary/30 text-primary border-primary/20";
    case "pending":
      return "bg-primary/10 text-primary border-primary/20";
    case "processing":
      return "bg-primary/10 text-primary border-primary/20";
    case "failed":
      return "bg-primary/10 text-red-500 border-primary/20";
    case "cancelled":
      return "bg-primary/10 text-gray-500 border-primary/20";
    default:
      return "bg-primary/10 text-primary border-primary/20";
  }
};

const getMethodIcon = (method: string) => {
  switch (method) {
    case "bank_transfer":
      return <Building2 className="size-4" />;
    case "mobile_money":
      return <Smartphone className="size-4" />;
    case "cash_deposit":
      return <Banknote className="size-4" />;
    default:
      return <Building2 className="size-4" />;
  }
};

export function DepositHistoryClient({ deposits }: DepositHistoryClientProps) {
  const handleViewAll = () => {
    toast.info("View All Deposits", {
      description: "Complete deposit history page coming soon",
    });
  };

  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Clock className="size-5 text-primary" />
          Recent Deposits
        </CardTitle>
        <CardDescription className="text-xs">
          Your latest transaction history
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {deposits.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-muted-foreground">No recent deposits</p>
            <p className="text-xs text-muted-foreground mt-1">
              Your transactions will appear here
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {deposits.slice(0, 4).map((deposit) => (
                <div
                  key={deposit.id}
                  className="flex flex-col gap-2 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="flex-shrink-0 mt-0.5">
                        {getMethodIcon(deposit.method)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">
                          {deposit.provider}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDistanceToNow(new Date(deposit.timestamp), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      {getStatusIcon(deposit.status)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-border/50">
                    <div className="text-left">
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="text-sm font-semibold tabular-nums mt-0.5">
                        {formatCurrency(deposit.amount, {
                          currency: deposit.currency,
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Received</p>
                      <p className="text-sm font-semibold tabular-nums text-primary mt-0.5">
                        {formatCurrency(deposit.sghsReceived, {
                          currency: "GHS",
                        })}{" "}
                        sGHS
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Badge
                      variant="outline"
                      className={`text-xs ${getStatusColor(deposit.status)}`}
                    >
                      {deposit.status}
                    </Badge>
                    {deposit.fee > 0 && (
                      <span className="text-xs text-muted-foreground">
                        Fee: {formatCurrency(deposit.fee, { currency: "GHS" })}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {deposits.length > 4 && (
              <>
                <Separator className="my-2" />
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={handleViewAll}
                >
                  <ExternalLink className="size-3 mr-2" />
                  View All ({deposits.length})
                </Button>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

