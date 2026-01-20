"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useClients } from "@/hooks/use-clients";
import type { ClientListItem } from "@/lib/api/clients";

import { ClientsDataTable } from "./data-table";
import { SectionCards } from "./section-cards";

function ClientsPageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <div className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-72" />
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
    </div>
  );
}

const buildStats = (clients: ClientListItem[]) => {
  const total = clients.length;
  const active = clients.filter(
    (client) => (client.accountStatus ?? client.status)?.toLowerCase() === "active"
  ).length;
  const inactive = clients.filter(
    (client) => (client.accountStatus ?? client.status)?.toLowerCase() !== "active"
  ).length;
  const now = Date.now();
  const recent = clients.filter((client) => {
    if (!client.createdAt) return false;
    const created = new Date(client.createdAt).getTime();
    return Number.isFinite(created) && now - created <= 1000 * 60 * 60 * 24 * 30;
  }).length;

  return {
    total,
    active,
    inactive,
    recent,
  };
};

export function ClientsPageClient() {
  const { data, error, isLoading } = useClients();
  const clients = data ?? [];
  const stats = useMemo(() => buildStats(clients), [clients]);
  const showStats = !error || clients.length > 0;

  if (isLoading && clients.length === 0) {
    return <ClientsPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {showStats && <SectionCards stats={stats} />}
      <ClientsDataTable data={clients} isLoading={isLoading} error={error} />
    </div>
  );
}
