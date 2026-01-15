import { getMintsServer } from "@/lib/api/mints.server";
import { MintsDataTable } from "./_components/data-table";

export default async function MintsHistoryPage() {
  const initialData = await getMintsServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <MintsDataTable initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />
    </div>
  );
}
