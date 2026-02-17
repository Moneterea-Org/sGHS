"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Eye, ArrowDown, ArrowUp, Calendar, FileText, Hash, CheckCircle, Clock, XCircle, Ban } from "lucide-react";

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
import { Transaction } from "@/types/transaction-history";

interface ViewTransactionDialogProps {
  transaction: Transaction;
  children: React.ReactNode;
}

export function ViewTransactionDialog({
  transaction,
  children,
}: ViewTransactionDialogProps) {
  const [open, setOpen] = useState(false);

  const amount = parseFloat(transaction.amount);
  const balanceAfter = parseFloat(transaction.balanceAfter);
  const createdAt = new Date(transaction.createdAt);
  const completedAt = transaction.completedAt ? new Date(transaction.completedAt) : null;
  const isDeposit = transaction.type === "DEPOSIT";

  // Format description for better readability
  const formatDescription = (description: string) => {
    if (!description) return null;

    // Pattern: "Deposit from [Source Bank] [Account Number] to [Destination Bank]"
    // First try with space between bank and account number
    const depositPatternWithSpace = /^Deposit from\s+(.+?)\s+(\d+)\s+to\s+(.+)$/i;
    const matchWithSpace = description.match(depositPatternWithSpace);

    if (matchWithSpace) {
      const [, sourceBank, accountNumber, destinationBank] = matchWithSpace;
      return {
        type: "deposit",
        sourceBank: sourceBank.trim(),
        accountNumber: accountNumber.trim(),
        destinationBank: destinationBank.trim(),
      };
    }

    // Pattern: "Deposit from [Source Bank][Account Number] to [Destination Bank]"
    // Handles cases where account number is directly attached (no space)
    // Look for a sequence of digits (at least 10 digits for account number) before "to"
    const depositPatternNoSpace = /^Deposit from\s+(.+?)(\d{10,})\s+to\s+(.+)$/i;
    const matchNoSpace = description.match(depositPatternNoSpace);

    if (matchNoSpace) {
      const [, sourceBank, accountNumber, destinationBank] = matchNoSpace;
      return {
        type: "deposit",
        sourceBank: sourceBank.trim(),
        accountNumber: accountNumber.trim(),
        destinationBank: destinationBank.trim(),
      };
    }

    // Pattern: "Withdrawal from [Source] to [Destination]"
    const withdrawalPattern = /^Withdrawal from (.+?)\s+to\s+(.+)$/i;
    const withdrawalMatch = description.match(withdrawalPattern);

    if (withdrawalMatch) {
      const [, source, destination] = withdrawalMatch;
      return {
        type: "withdrawal",
        source: source.trim(),
        destination: destination.trim(),
      };
    }

    // If no pattern matches, return as-is
    return {
      type: "plain",
      text: description,
    };
  };

  const formattedDescription = transaction.description
    ? formatDescription(transaction.description)
    : null;

  const getStatusIcon = () => {
    switch (transaction.status) {
      case "COMPLETED":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "PENDING":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "FAILED":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "CANCELLED":
        return <Ban className="h-4 w-4 text-gray-600" />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transaction Details</DialogTitle>
          <DialogDescription>
            View complete information about this transaction
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status and Amount */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <div className="flex items-center gap-2 mt-1">
                {getStatusIcon()}
                <Badge
                  className={`${
                    transaction.status === "COMPLETED"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : transaction.status === "PENDING"
                      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      : transaction.status === "FAILED"
                      ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                  }`}
                >
                  {transaction.status}
                </Badge>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Amount</p>
              <p className={`text-2xl font-bold mt-1 ${isDeposit ? "text-green-600" : "text-red-600"}`}>
                {isDeposit ? "+" : "-"} {transaction.currency} {amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
            <p className="text-sm font-mono bg-muted p-2 rounded">{transaction.reference}</p>
          </div>

          {/* Transaction Type */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {isDeposit ? (
                <ArrowDown className="h-4 w-4 text-green-600" />
              ) : (
                <ArrowUp className="h-4 w-4 text-red-600" />
              )}
              <p className="text-sm font-medium">Transaction Type</p>
            </div>
            <Badge
              variant="secondary"
              className={`${
                isDeposit
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              } px-2 py-1`}
            >
              {transaction.type}
            </Badge>
          </div>

          {/* Description */}
          {formattedDescription && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-medium">Description</p>
              </div>
              <div className="bg-muted p-3 rounded space-y-2">
                {formattedDescription.type === "deposit" && (
                  <>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">From</p>
                      <p className="text-sm font-medium">{formattedDescription.sourceBank}</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        Account: {formattedDescription.accountNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 py-1">
                      <ArrowDown className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">To</p>
                      <p className="text-sm font-medium">{formattedDescription.destinationBank}</p>
                    </div>
                  </>
                )}
                {formattedDescription.type === "withdrawal" && (
                  <>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">From</p>
                      <p className="text-sm font-medium">{formattedDescription.source}</p>
                    </div>
                    <div className="flex items-center gap-2 py-1">
                      <ArrowUp className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">To</p>
                      <p className="text-sm font-medium">{formattedDescription.destination}</p>
                    </div>
                  </>
                )}
                {formattedDescription.type === "plain" && (
                  <p className="text-sm whitespace-pre-wrap break-words">
                    {formattedDescription.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Balance After */}
          <div className="space-y-2">
            <p className="text-sm font-medium">Balance After Transaction</p>
            <p className="text-lg font-semibold bg-muted p-3 rounded">
              {transaction.currency} {balanceAfter.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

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
              {completedAt && (
                <p className="text-sm">
                  <span className="font-medium">Completed:</span> {format(completedAt, "MMM dd, yyyy HH:mm:ss")}
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

