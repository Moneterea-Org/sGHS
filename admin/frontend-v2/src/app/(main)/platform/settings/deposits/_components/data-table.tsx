"use client";
"use no memo";

import * as React from "react";
import { Building2, Plus, Search, Smartphone, Wallet, Building } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import type { PaymentAccount } from "@/lib/api/payment-accounts";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { paymentAccountColumns } from "./columns";
import { AddPaymentAccountDialog } from "./add-payment-account-dialog";
import { AddBankDialog } from "./add-bank-dialog";

interface PaymentAccountsDataTableProps {
  data: PaymentAccount[];
  isLoading: boolean;
  error?: Error | null;
}

function PaymentAccountsTableSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <div className="space-y-2 p-4">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
        </div>
      </div>
    </div>
  );
}

export function PaymentAccountsDataTable({ data: initialData, isLoading, error }: PaymentAccountsDataTableProps) {
  // Stable data reference so the table & pagination react correctly to cache updates
  const [data, setData] = React.useState(() => initialData);
  const prevDataRef = React.useRef(initialData);

  // Update local data when IDs or status changes (for reactivity after mutations)
  React.useEffect(() => {
    const prevKey = prevDataRef.current.map((d) => `${d.id}:${d.isActive}`).sort().join(",");
    const newKey = initialData.map((d) => `${d.id}:${d.isActive}`).sort().join(",");

    if (prevKey !== newKey) {
      setData(initialData);
      prevDataRef.current = initialData;
    }
  }, [initialData]);

  const table = useDataTableInstance({
    data,
    columns: paymentAccountColumns,
    getRowId: (row) => row.id,
  });

  const providerColumn = table.getColumn("provider");
  const typeColumn = table.getColumn("type");
  const statusColumn = table.getColumn("isActive");

  if (isLoading && data.length === 0) {
    return <PaymentAccountsTableSkeleton />;
  }

  if (error && data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>Unable to load payment accounts</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching payment accounts. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (data.length === 0) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>No payment accounts</EmptyTitle>
          <EmptyDescription>Get started by adding a new payment account.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Payment Accounts</h2>
          <p className="text-muted-foreground text-sm">Manage bank and mobile money accounts for deposits.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search accounts..."
              className="pl-8"
              value={(providerColumn?.getFilterValue() as string) ?? ""}
              onChange={(event) => providerColumn?.setFilterValue(event.target.value)}
            />
          </div>
          <DataTableViewOptions table={table} />
          <AddBankDialog
            trigger={
              <Button variant="outline" size="sm">
                <Building />
                <span className="hidden lg:inline">Add Bank</span>
              </Button>
            }
          />
          <AddPaymentAccountDialog
            trigger={
              <Button variant="outline" size="sm">
                <Plus />
                <span className="hidden lg:inline">Add Account</span>
              </Button>
            }
          />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <DataTable table={table} columns={paymentAccountColumns} />
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
