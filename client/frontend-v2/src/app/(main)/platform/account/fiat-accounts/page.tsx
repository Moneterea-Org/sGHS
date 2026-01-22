import { FiatAccountsDataTable } from "./_components/data-table";

export default function FiatAccountsPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <FiatAccountsDataTable />
    </div>
  );
}
