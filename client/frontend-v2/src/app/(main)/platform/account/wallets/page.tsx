import { WalletsDataTable } from "./_components/data-table";

export default function WalletsPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <WalletsDataTable />
    </div>
  );
}
