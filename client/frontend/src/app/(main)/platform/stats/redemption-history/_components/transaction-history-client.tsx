"use client";

import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useRedemptionHistory } from "@/hooks/use-redemption-history";
import { TransactionHistoryResponse } from "@/types/transaction-history";

import { DataTable } from "./data-table";

interface TransactionHistoryClientProps {
  initialData: TransactionHistoryResponse | null;
}

export function TransactionHistoryClient({ initialData }: TransactionHistoryClientProps) {
  const { data, isLoading, isError, error } = useRedemptionHistory(50, 0, initialData);

  // Use query data (which includes initialData if provided)
  const transactionData = data;

  if (isLoading && !initialData) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Loading redemption history...
          </p>
        </div>
      </div>
    );
  }

  if (isError && !initialData) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error?.message || "Failed to load redemption history. Please try again."}
        </AlertDescription>
      </Alert>
    );
  }

  if (!transactionData || !transactionData.transactions || transactionData.transactions.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
        <div className="text-center">
          <p className="text-muted-foreground">No redemption transactions found.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Your redemption history will appear here once you redeem your first sGHS tokens.
          </p>
        </div>
      </div>
    );
  }

  return <DataTable data={transactionData.transactions} />;
}

