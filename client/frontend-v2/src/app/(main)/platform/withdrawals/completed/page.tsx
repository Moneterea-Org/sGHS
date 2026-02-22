import { getCompletedWithdrawalsServer } from "@/lib/api/withdrawals.server";
import { CompletedWithdrawalsDataTable } from "./_components/data-table";

export default async function CompletedWithdrawalsPage() {
  const initialData = await getCompletedWithdrawalsServer();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <CompletedWithdrawalsDataTable
        initialData={initialData}
        initialDataUpdatedAt={Date.now()}
      />
    </div>
  );
}
