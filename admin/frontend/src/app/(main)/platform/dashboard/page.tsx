import { dashboardServerService } from "@/services/dashboard.server";
import { DashboardData } from "@/types/dashboard";
import { DashboardPageClient } from "./_components/dashboard-page-client";

export default async function SGHSPlatformDashboard() {
  // Fetch dashboard data server-side on page load
  let initialData: DashboardData | undefined = undefined;

  try {
    initialData = await dashboardServerService.getDashboardData();
  } catch (error) {
    console.error("Failed to fetch dashboard data server-side:", error);
    // If server-side fetch fails, initialData will be undefined
    // Client-side React Query will handle retry
  }

  return <DashboardPageClient initialData={initialData} />;
}
