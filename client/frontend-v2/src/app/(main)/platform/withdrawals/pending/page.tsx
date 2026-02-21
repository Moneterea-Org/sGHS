import { getPendingWithdrawalsServer } from "@/lib/api/withdrawals.server";
import { PendingWithdrawalsDataTable } from "./_components/data-table";

export default async function PendingWithdrawalsPage() {
  const initialData = await getPendingWithdrawalsServer();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PendingWithdrawalsDataTable
        initialData={initialData}
        initialDataUpdatedAt={Date.now()}
      />
    </div>
  );
}
