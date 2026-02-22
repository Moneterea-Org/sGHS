import { getDashboardDataServer } from "@/lib/api/dashboard.server";
import { DashboardPageClient } from "./_components/dashboard-page-client";

export default async function Page() {
  const initialData = await getDashboardDataServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <DashboardPageClient
      initialData={initialData}
      initialDataUpdatedAt={initialDataUpdatedAt}
    />
  );
}
