import { staffServerService } from "@/services/staff.server";
import { StaffListItem } from "@/types/staff";
import { StaffPageClient } from "./_components/staff-page-client";

export default async function Page() {
  // Fetch staff data server-side on page load
  let initialData: StaffListItem[] = [];

  try {
    initialData = await staffServerService.getAllStaff();
  } catch (error) {
    console.error("Failed to fetch staff server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <StaffPageClient initialData={initialData} />;
}
