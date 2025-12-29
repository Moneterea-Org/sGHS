"use client";

import { formatDistanceToNow } from "date-fns";
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

import { type Receipt, TransactionStatus } from "./schema";

interface RecentReceiptsProps {
  receipts: Receipt[];
  onViewAll?: () => void;
}

const getStatusIcon = (status: TransactionStatus) => {
  switch (status) {
    case "completed":
      return <CheckCircle className="size-4 text-green-500" />;
    case "pending":
      return <Clock className="size-4 text-yellow-500" />;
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
    case "failed":
      return "bg-red-100 text-red-800 border-red-200";
    case "cancelled":
      return "bg-gray-100 text-gray-800 border-gray-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

export function RecentReceipts({ receipts, onViewAll }: RecentReceiptsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Receipts</CardTitle>
        <CardDescription>
          Your latest sGHS received transactions and their status.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {receipts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No recent receipts</p>
            <p className="text-sm text-muted-foreground mt-1">
              Share your address to start receiving sGHS
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {receipts.slice(0, 5).map((receipt) => (
                <div
                  key={receipt.id}
                  className="flex items-center gap-3 p-3 rounded-lg border"
                >
                  <Avatar className="size-10">
                    <AvatarFallback className="text-xs">
                      {getInitials(receipt.senderName)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium truncate">
                        {receipt.senderName}
                      </p>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getStatusColor(receipt.status)}`}
                      >
                        {receipt.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="truncate font-mono">
                        {receipt.sender.slice(0, 6)}...
                        {receipt.sender.slice(-4)}
                      </span>
                      <span>•</span>
                      <span>
                        {formatDistanceToNow(new Date(receipt.timestamp), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                    {receipt.memo && (
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        "{receipt.memo}"
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(receipt.status)}
                      <span className="font-medium tabular-nums text-green-600">
                        +
                        {formatCurrency(receipt.amount, {
                          currency: receipt.currency,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {receipts.length > 5 && (
              <>
                <Separator />
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={onViewAll}
                >
                  <ExternalLink className="size-4 mr-2" />
                  View All Receipts
                </Button>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
