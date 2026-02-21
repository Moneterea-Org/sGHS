import { getPayoutsCompletedServer } from "@/lib/api/payouts.server";
import { CompletedPayoutsPageClient } from "./_components/completed-payouts-page-client";

export default async function CompletedPayoutsPage() {
  const initialData = await getPayoutsCompletedServer();
  return (
    <CompletedPayoutsPageClient initialData={initialData} initialDataUpdatedAt={Date.now()} />
  );
}
