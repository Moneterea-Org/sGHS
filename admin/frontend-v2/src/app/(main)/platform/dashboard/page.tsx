import { dashboardServerService } from "@/services/dashboard.server";
import { DashboardPageClient } from "./_components/dashboard-page-client";

export default async function Page() {
  const initialData = await dashboardServerService.getDashboardData();
  const initialDataUpdatedAt = Date.now();

  return <DashboardPageClient initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />;
}
