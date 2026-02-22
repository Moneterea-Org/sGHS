import { dashboardServerService } from "@/services/dashboard.server";
import { DashboardPageClient } from "./_components/dashboard-page-client";

export default async function Page() {
  let initialData: Awaited<ReturnType<typeof dashboardServerService.getDashboardData>> | undefined;
  let initialDataUpdatedAt: number | undefined;

  try {
    initialData = await dashboardServerService.getDashboardData();
    initialDataUpdatedAt = Date.now();
  } catch {
    initialData = undefined;
    initialDataUpdatedAt = undefined;
  }

  return (
    <DashboardPageClient
      initialData={initialData}
      initialDataUpdatedAt={initialDataUpdatedAt}
    />
  );
}
