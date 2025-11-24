import { DataTable } from "./_components/data-table";

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">sGHS Clients</h1>
          <p className="text-muted-foreground">
            Manage clients for digital Ghana Cedi - Stablecoin transactions and
            services.
          </p>
        </div>
      </div>
      <DataTable />
    </div>
  );
}
