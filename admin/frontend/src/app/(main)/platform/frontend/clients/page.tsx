import { clientsServerService } from "@/services/clients.server";
import { Client } from "./_components/schema";
import { DataTable } from "./_components/data-table";

export default async function Page() {
  // Fetch clients server-side on page load
  let initialData: Client[] = [];
  
  try {
    initialData = await clientsServerService.getAll();
  } catch (error) {
    console.error("Failed to fetch clients server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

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
      <DataTable initialData={initialData} />
    </div>
  );
}
