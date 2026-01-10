"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Eye, User, Building2, CreditCard, Calendar, FileText, Hash, Wallet, TrendingDown, Coins } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PendingRedemption } from "@/types/pending-redemptions";

interface ViewRedemptionDialogProps {
  redemption: PendingRedemption;
  children: React.ReactNode;
}

export function ViewRedemptionDialog({
  redemption,
  children,
}: ViewRedemptionDialogProps) {
  const [open, setOpen] = useState(false);

  const cryptoAmount = parseFloat(redemption.cryptoAmount);
  const fiatAmount = parseFloat(redemption.fiatAmount);
  const processingFee = parseFloat(redemption.processingFee);
  const exchangeRate = parseFloat(redemption.exchangeRate);
  const createdAt = new Date(redemption.createdAt);
  const receivedAt = new Date(redemption.receivedAt);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Redemption Details</DialogTitle>
          <DialogDescription>
            View complete information about this pending redemption
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status and Amount */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge
                className={`mt-1 ${
                  redemption.status === "PENDING"
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    : ""
                }`}
              >
                {redemption.status}
              </Badge>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">sGHS Amount</p>
              <p className="text-2xl font-bold mt-1">
                {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS
              </p>
            </div>
          </div>

          <Separator />

          {/* User Information */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">User Information</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">Name:</span> {redemption.user.firstName} {redemption.user.lastName}
              </p>
              <p className="text-sm">
                <span className="font-medium">Email:</span> {redemption.user.email}
              </p>
            </div>
          </div>

          {/* Wallet Information */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Wallet Address</p>
            </div>
            <div className="bg-muted p-3 rounded">
              <p className="text-sm font-mono">
                {(redemption.wallet || (redemption as any).fromWallet)?.address || 'N/A'}
              </p>
            </div>
          </div>

          {/* Transaction Details */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Transaction Hash</p>
            </div>
            <div className="bg-muted p-3 rounded">
              <p className="text-sm font-mono">{redemption.userTxHash}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Block Number: {redemption.userTxBlockNumber}
              </p>
            </div>
          </div>

          {/* Amount Details */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Amount Details</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">sGHS Amount:</span>{" "}
                {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS
              </p>
              <p className="text-sm">
                <span className="font-medium">Fiat Amount:</span> {redemption.fiatCurrency}{" "}
                {fiatAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-sm">
                <span className="font-medium">Exchange Rate:</span> {exchangeRate}
              </p>
              <p className="text-sm">
                <span className="font-medium">Processing Fee:</span> {redemption.fiatCurrency}{" "}
                {processingFee.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-sm">
                <span className="font-medium">Total Fee:</span> {redemption.fiatCurrency}{" "}
                {parseFloat(redemption.totalFee).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Redeem Method */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {redemption.redeemMethod === "BANK_TRANSFER" ? (
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Building2 className="h-4 w-4 text-muted-foreground" />
              )}
              <p className="text-sm font-medium">Redeem Method</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">Type:</span>{" "}
                {redemption.redeemMethod === "BANK_TRANSFER" ? "Bank Transfer" : "Mobile Money"}
              </p>
              <p className="text-sm">
                <span className="font-medium">Provider:</span> {redemption.fiatAccount.provider}
              </p>
              <p className="text-sm">
                <span className="font-medium">Account Name:</span> {redemption.fiatAccount.accountName}
              </p>
              <p className="text-sm">
                <span className="font-medium">Account Number:</span>{" "}
                <span className="font-mono">{redemption.fiatAccount.accountNumber}</span>
              </p>
            </div>
          </div>

          {/* Description */}
          {redemption.description && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-medium">Description</p>
              </div>
              <p className="text-sm bg-muted p-3 rounded">{redemption.description}</p>
            </div>
          )}

          {/* Timestamps */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Timestamps</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">Created:</span> {format(createdAt, "MMM dd, yyyy HH:mm:ss")}
              </p>
              <p className="text-sm">
                <span className="font-medium">Received:</span>{" "}
                {format(receivedAt, "MMM dd, yyyy HH:mm:ss")}
              </p>
            </div>
          </div>

          {/* Chain Information */}
          <div className="space-y-2">
            <p className="text-sm font-medium">Blockchain Information</p>
            <div className="bg-muted p-3 rounded space-y-1 text-xs">
              <p>
                <span className="font-medium">Chain ID:</span> {redemption.chainId}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
