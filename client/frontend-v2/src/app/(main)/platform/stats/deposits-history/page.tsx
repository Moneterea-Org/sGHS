import { DepositsDataTable } from "./_components/data-table";

export default function DepositsHistoryPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <DepositsDataTable />
    </div>
  );
}
