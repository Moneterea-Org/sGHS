import { getWithdrawalsPendingServer } from "@/lib/api/withdrawals.server";
import { PendingWithdrawalsPageClient } from "./_components/pending-withdrawals-page-client";

export default async function PendingWithdrawalsPage() {
  const initialData = await getWithdrawalsPendingServer();
  return <PendingWithdrawalsPageClient initialData={initialData} initialDataUpdatedAt={Date.now()} />;
}
