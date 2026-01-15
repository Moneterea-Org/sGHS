import { getWalletsServer } from "@/lib/api/wallets.server";
import { WalletsDataTable } from "./_components/data-table";

export default async function WalletsPage() {
  const initialData = await getWalletsServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <WalletsDataTable initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />
    </div>
  );
}
