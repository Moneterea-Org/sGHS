"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Eye, User, Building2, CreditCard, Calendar, FileText, Hash } from "lucide-react";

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
import { PendingDeposit } from "@/types/pending-deposits";

interface ViewDepositDialogProps {
  deposit: PendingDeposit;
  children: React.ReactNode;
}

export function ViewDepositDialog({
  deposit,
  children,
}: ViewDepositDialogProps) {
  const [open, setOpen] = useState(false);

  const amount = parseFloat(deposit.amount);
  const createdAt = new Date(deposit.createdAt);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Deposit Details</DialogTitle>
          <DialogDescription>
            View complete information about this pending deposit
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status and Amount */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge
                className={`mt-1 ${
                  deposit.status === "PENDING"
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    : ""
                }`}
              >
                {deposit.status}
              </Badge>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Amount</p>
              <p className="text-2xl font-bold mt-1">
                {deposit.currency} {amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <Separator />

          {/* Reference */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Reference</p>
            </div>
            <p className="text-sm font-mono bg-muted p-2 rounded">{deposit.reference}</p>
          </div>

          {/* User Information */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">User Information</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">Name:</span> {deposit.user.firstName} {deposit.user.lastName}
              </p>
              <p className="text-sm">
                <span className="font-medium">Email:</span> {deposit.user.email}
              </p>
              <p className="text-sm">
                <span className="font-medium">User ID:</span> <span className="font-mono">{deposit.user.id}</span>
              </p>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {deposit.metadata.paymentMethod === "BANK" ? (
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Building2 className="h-4 w-4 text-muted-foreground" />
              )}
              <p className="text-sm font-medium">Payment Method</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">Type:</span>{" "}
                {deposit.metadata.paymentMethod === "BANK" ? "Bank Transfer" : "Mobile Money"}
              </p>
              <p className="text-sm">
                <span className="font-medium">Provider:</span> {deposit.metadata.paymentAccountProvider}
              </p>
              <p className="text-sm">
                <span className="font-medium">Account Number:</span>{" "}
                <span className="font-mono">{deposit.metadata.paymentAccountNumber}</span>
              </p>
              {deposit.metadata.userReferenceNumber && (
                <p className="text-sm">
                  <span className="font-medium">User Reference:</span>{" "}
                  <span className="font-mono">{deposit.metadata.userReferenceNumber}</span>
                </p>
              )}
            </div>
          </div>

          {/* Fiat Account */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Fiat Account</p>
            </div>
            <div className="bg-muted p-3 rounded space-y-1">
              <p className="text-sm">
                <span className="font-medium">Account Name:</span> {deposit.fiatAccount.accountName}
              </p>
              <p className="text-sm">
                <span className="font-medium">Account Number:</span>{" "}
                <span className="font-mono">{deposit.fiatAccount.accountNumber}</span>
              </p>
            </div>
          </div>

          {/* Description */}
          {deposit.description && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-medium">Description</p>
              </div>
              <p className="text-sm bg-muted p-3 rounded">{deposit.description}</p>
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
                <span className="font-medium">Initiated:</span>{" "}
                {format(new Date(deposit.metadata.initiatedAt), "MMM dd, yyyy HH:mm:ss")}
              </p>
            </div>
          </div>

          {/* Metadata */}
          <div className="space-y-2">
            <p className="text-sm font-medium">Additional Information</p>
            <div className="bg-muted p-3 rounded space-y-1 text-xs">
              <p>
                <span className="font-medium">Balance Before:</span> {deposit.currency}{" "}
                {parseFloat(deposit.balanceBefore).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p>
                <span className="font-medium">Balance After:</span> {deposit.currency}{" "}
                {parseFloat(deposit.balanceAfter).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p>
                <span className="font-medium">Fiat Amount:</span> {deposit.currency}{" "}
                {deposit.metadata.fiatAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

