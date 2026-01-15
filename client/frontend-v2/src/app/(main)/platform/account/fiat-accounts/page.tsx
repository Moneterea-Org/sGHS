import { getFiatAccountsServer } from "@/lib/api/fiat-accounts.server";
import { FiatAccountsDataTable } from "./_components/data-table";

export default async function FiatAccountsPage() {
  const initialData = await getFiatAccountsServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <FiatAccountsDataTable initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />
    </div>
  );
}