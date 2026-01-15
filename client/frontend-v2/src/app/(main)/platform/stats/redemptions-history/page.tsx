import { getRedemptionsServer } from "@/lib/api/redeems.server";
import { RedemptionsDataTable } from "./_components/data-table";

export default async function RedemptionsHistoryPage() {
  const initialData = await getRedemptionsServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <RedemptionsDataTable initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />
    </div>
  );
}