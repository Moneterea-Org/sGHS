import { getPayoutsPendingServer } from "@/lib/api/payouts.server";
import { PendingPayoutsPageClient } from "./_components/pending-payouts-page-client";

export default async function PendingPayoutsPage() {
  const initialData = await getPayoutsPendingServer();
  return (
    <PendingPayoutsPageClient initialData={initialData} initialDataUpdatedAt={Date.now()} />
  );
}
