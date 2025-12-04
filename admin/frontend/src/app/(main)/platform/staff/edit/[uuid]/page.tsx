import { staffServerService } from "@/services/staff.server";
import { EditStaffPageClient } from "./_components/edit-staff-page-client";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  // Fetch staff data server-side on page load
  let initialStaffDetails = null;

  try {
    initialStaffDetails = await staffServerService.getStaffById(uuid);
  } catch (error) {
    console.error("Failed to fetch staff details server-side:", error);
    // If server-side fetch fails, initialData will be null
    // Client-side React Query will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Edit Staff Member
          </h1>
          <p className="text-muted-foreground">
            Update staff member information, permissions, and employment details
          </p>
        </div>
      </div>
      <EditStaffPageClient uuid={uuid} initialStaffDetails={initialStaffDetails} />
    </div>
  );
}
