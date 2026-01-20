"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaymentAccounts } from "@/hooks/use-payment-accounts";
import type { PaymentAccount } from "@/lib/api/payment-accounts";

import { PaymentAccountsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";
import { ViewBanksDialog } from "./view-banks-dialog";

function PaymentAccountsPageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-[400px]" />
    </div>
  );
}

export function PaymentAccountsPageClient({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData: PaymentAccount[];
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = usePaymentAccounts(initialData, initialDataUpdatedAt, undefined, true);
  const accounts = data ?? initialData;

  if (isLoading && !initialData) {
    return <PaymentAccountsPageSkeleton />;
  }

  if (error && !initialData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Unable to load payment accounts. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Deposit Accounts</h1>
          <p className="text-muted-foreground">Manage payment accounts for customer deposits.</p>
        </div>
        <ViewBanksDialog
          trigger={
            <Button variant="outline" size="sm">
              View Banks
            </Button>
          }
        />
      </div>
      <SectionCards accounts={accounts} />
      <PaymentAccountsDataTable data={accounts} isLoading={isLoading} error={error} />
    </div>
  );
}

