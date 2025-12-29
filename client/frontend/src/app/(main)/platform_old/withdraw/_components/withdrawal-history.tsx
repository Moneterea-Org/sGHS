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

import { type Withdrawal, TransactionStatus } from "./schema";

interface WithdrawalHistoryProps {
  withdrawals: Withdrawal[];
  onViewAll?: () => void;
}

const getStatusIcon = (status: TransactionStatus) => {
  switch (status) {
    case "completed":
      return <CheckCircle className="size-4 text-green-500" />;
    case "pending":
      return <Clock className="size-4 text-yellow-500" />;
    case "processing":
      return <Clock className="size-4 text-blue-500" />;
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
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "processing":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "failed":
      return "bg-red-100 text-red-800 border-red-200";
    case "cancelled":
      return "bg-gray-100 text-gray-800 border-gray-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const getMethodIcon = (method: string) => {
  switch (method) {
    case "bank_transfer":
      return <Building2 className="size-4" />;
    case "mobile_money":
      return <Smartphone className="size-4" />;
    case "cash_pickup":
      return <Banknote className="size-4" />;
    default:
      return <Building2 className="size-4" />;
  }
};

export function WithdrawalHistory({
  withdrawals,
  onViewAll,
}: WithdrawalHistoryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Withdrawal History</CardTitle>
        <CardDescription>
          Track your recent sGHS to GHS conversion transactions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {withdrawals.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No recent withdrawals</p>
            <p className="text-sm text-muted-foreground mt-1">
              Start by selecting a withdrawal method above
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {withdrawals.slice(0, 5).map((withdrawal) => (
                <div
                  key={withdrawal.id}
                  className="flex items-center gap-3 p-3 rounded-lg border"
                >
                  <div className="flex-shrink-0">
                    {getMethodIcon(withdrawal.method)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium truncate">
                        {withdrawal.provider}
                      </p>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getStatusColor(withdrawal.status)}`}
                      >
                        {withdrawal.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{withdrawal.reference}</span>
                      <span>•</span>
                      <span>
                        {formatDistanceToNow(new Date(withdrawal.timestamp), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(withdrawal.status)}
                      <div className="text-right">
                        <div className="font-medium tabular-nums text-red-600">
                          -
                          {formatCurrency(withdrawal.amount, {
                            currency: "GHS",
                          })}{" "}
                          sGHS
                        </div>
                        <div className="text-xs text-green-600">
                          →{" "}
                          {formatCurrency(withdrawal.ghsReceived, {
                            currency: "GHS",
                          })}
                        </div>
                        {withdrawal.fee > 0 && (
                          <div className="text-xs text-muted-foreground">
                            Fee:{" "}
                            {formatCurrency(withdrawal.fee, {
                              currency: "GHS",
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {withdrawals.length > 5 && (
              <>
                <Separator />
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={onViewAll}
                >
                  <ExternalLink className="size-4 mr-2" />
                  View All Withdrawals
                </Button>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
