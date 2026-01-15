import { getDepositsServer } from "@/lib/api/deposits.server";
import { DepositsDataTable } from "./_components/data-table";

export default async function DepositsHistoryPage() {
  const initialData = await getDepositsServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <DepositsDataTable initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />
    </div>
  );
}