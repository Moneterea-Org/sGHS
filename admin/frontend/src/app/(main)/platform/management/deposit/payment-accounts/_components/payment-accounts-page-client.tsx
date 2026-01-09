"use client";

import { Loader2, AlertCircle } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAllPaymentAccounts } from "@/hooks/use-payment-accounts";
import { PaymentAccount } from "@/types/payment-accounts";

import { DataTable } from "./data-table";
import { AddSupportedBanksDialog } from "./add-supported-banks-dialog";
import CreatePaymentAccountDialog from "./create-payment-account-dialog";
import { SupportedBanksList } from "./supported-banks-list";

interface PaymentAccountsPageClientProps {
  initialPaymentAccounts?: PaymentAccount[];
}

export function PaymentAccountsPageClient({
  initialPaymentAccounts,
}: PaymentAccountsPageClientProps) {
  const [isAddBanksDialogOpen, setIsAddBanksDialogOpen] = useState(false);
  const [isCreateAccountDialogOpen, setIsCreateAccountDialogOpen] = useState(false);

  // Use the query hook for real-time updates
  const { data, isLoading, isError, error } = useAllPaymentAccounts(
    undefined,
    true,
    initialPaymentAccounts
  );

  // Use data from query or fallback to initialPaymentAccounts - ensures data is always available
  const currentData = data ?? initialPaymentAccounts ?? [];

  // Show loading state only if we don't have initialPaymentAccounts
  if (isLoading && !initialPaymentAccounts) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Fiat Accounts
            </h1>
            <p className="text-muted-foreground">
              Manage fiat accounts for processing transactions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AddSupportedBanksDialog
              isDialogOpen={isAddBanksDialogOpen}
              setIsDialogOpen={setIsAddBanksDialogOpen}
            />
            <CreatePaymentAccountDialog
              isDialogOpen={isCreateAccountDialogOpen}
              setIsDialogOpen={setIsCreateAccountDialogOpen}
            />
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading fiat accounts...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isError && currentData.length === 0) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Fiat Accounts
            </h1>
            <p className="text-muted-foreground">
              Manage fiat accounts for processing transactions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AddSupportedBanksDialog
              isDialogOpen={isAddBanksDialogOpen}
              setIsDialogOpen={setIsAddBanksDialogOpen}
            />
            <CreatePaymentAccountDialog
              isDialogOpen={isCreateAccountDialogOpen}
              setIsDialogOpen={setIsCreateAccountDialogOpen}
            />
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message || "Failed to load fiat accounts. Please try again."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (currentData.length === 0) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Fiat Accounts
            </h1>
            <p className="text-muted-foreground">
              Manage fiat accounts for processing transactions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AddSupportedBanksDialog
              isDialogOpen={isAddBanksDialogOpen}
              setIsDialogOpen={setIsAddBanksDialogOpen}
            />
            <CreatePaymentAccountDialog
              isDialogOpen={isCreateAccountDialogOpen}
              setIsDialogOpen={setIsCreateAccountDialogOpen}
            />
          </div>
        </div>
        <div className="grid gap-6">
          <SupportedBanksList />
          <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
            <div className="text-center">
              <p className="text-muted-foreground">No fiat accounts found.</p>
              <p className="text-sm text-muted-foreground mt-1">
                Click &quot;Add Fiat Account&quot; to create your first fiat account.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Fiat Accounts
          </h1>
          <p className="text-muted-foreground">
            Manage fiat accounts for processing transactions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AddSupportedBanksDialog
            isDialogOpen={isAddBanksDialogOpen}
            setIsDialogOpen={setIsAddBanksDialogOpen}
          />
          <CreatePaymentAccountDialog
            isDialogOpen={isCreateAccountDialogOpen}
            setIsDialogOpen={setIsCreateAccountDialogOpen}
          />
        </div>
      </div>
      <div className="grid gap-6">
        <SupportedBanksList />
        <DataTable data={currentData} />
      </div>
    </div>
  );
}

