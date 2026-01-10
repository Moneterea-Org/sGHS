"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Eye, User, Wallet, Calendar, FileText, Hash, AlertCircle, XCircle } from "lucide-react";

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
import { FailedRedemption } from "@/services/failed-redemptions.service";

interface ViewFailedRedemptionDialogProps {
  redemption: FailedRedemption;
  children: React.ReactNode;
}

export function ViewFailedRedemptionDialog({
  redemption,
  children,
}: ViewFailedRedemptionDialogProps) {
  const [open, setOpen] = useState(false);

  const cryptoAmount = parseFloat(redemption.cryptoAmount);
  const fiatAmount = parseFloat(redemption.fiatAmount);
  const processingFee = parseFloat(redemption.processingFee);
  const metadata = redemption.metadata || {};
  const tokensRefunded = metadata.tokensRefunded === true;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Failed Redemption Details</DialogTitle>
          <DialogDescription>
            View complete information about this failed redemption
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status and Amount */}
          <div className="flex items-center justify-between">
            <Badge variant="destructive" className="px-3 py-1">
              <XCircle className="h-3 w-3 mr-1" />
              FAILED
            </Badge>
            <div className="text-right">
              <p className="text-2xl font-bold">
                {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS
              </p>
              <p className="text-sm text-muted-foreground">
                {redemption.fiatCurrency} {fiatAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <Separator />

          {/* Failure Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Failure Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Failure Reason</p>
                <p className="text-sm mt-1">{redemption.failureReason || "Unknown error"}</p>
              </div>
              {redemption.failedAt && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Failed At</p>
                  <p className="text-sm mt-1">
                    {format(new Date(redemption.failedAt), "MMM dd, yyyy HH:mm:ss")}
                  </p>
                </div>
              )}
            </div>
            {metadata.burnError && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Burn Error</p>
                <p className="text-sm mt-1 text-destructive">{metadata.burnError}</p>
              </div>
            )}
            {metadata.refundTransactionError && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Refund Transaction Error</p>
                <p className="text-sm mt-1 text-destructive">{metadata.refundTransactionError}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Refund Status */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Refund Status</h3>
            <Badge variant={tokensRefunded ? "default" : "destructive"}>
              {tokensRefunded ? "Tokens Refunded" : "Tokens Not Refunded"}
            </Badge>
            {tokensRefunded && metadata.refundedAt && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Refunded At</p>
                <p className="text-sm mt-1">
                  {format(new Date(metadata.refundedAt as string), "MMM dd, yyyy HH:mm:ss")}
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* User Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-5 w-5" />
              User Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Name</p>
                <p className="text-sm mt-1">
                  {redemption.user.firstName} {redemption.user.lastName}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Email</p>
                <p className="text-sm mt-1">{redemption.user.email}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Wallet Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Wallet Information
            </h3>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Wallet Address</p>
              <p className="text-sm font-mono mt-1 break-all">
                {(redemption.wallet || (redemption as any).fromWallet)?.address || "Unknown"}
              </p>
            </div>
            {redemption.userTxHash && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Transaction Hash</p>
                <p className="text-sm font-mono mt-1 break-all">{redemption.userTxHash}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Transaction Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Transaction Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Processing Fee</p>
                <p className="text-sm mt-1">
                  {redemption.fiatCurrency} {processingFee.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chain ID</p>
                <p className="text-sm mt-1">{redemption.chainId}</p>
              </div>
              {redemption.createdAt && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Created At</p>
                  <p className="text-sm mt-1">
                    {format(new Date(redemption.createdAt), "MMM dd, yyyy HH:mm:ss")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

