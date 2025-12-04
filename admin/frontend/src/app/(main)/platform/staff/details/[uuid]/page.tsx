import { staffServerService } from "@/services/staff.server";
import { StaffDetailsPageClient } from "./_components/staff-details-page-client";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  // Fetch all data server-side in parallel
  let initialStaffDetails = null;
  let initialAuditLogs: any[] = [];
  let initialActivityLogs: any[] = [];

  try {
    const [staffDetails, auditLogs, activityLogs] = await Promise.all([
      staffServerService.getStaffById(uuid),
      staffServerService.getStaffAuditLogs(uuid).catch(() => []),
      staffServerService.getStaffActivityLogs(uuid).catch(() => []),
    ]);

    initialStaffDetails = staffDetails;
    initialAuditLogs = auditLogs;
    initialActivityLogs = activityLogs;
  } catch (error) {
    console.error("Failed to fetch staff details server-side:", error);
    // If server-side fetch fails, initialData will be null/empty
    // Client-side React Query will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <StaffDetailsPageClient
        uuid={uuid}
        initialStaffDetails={initialStaffDetails}
        initialAuditLogs={initialAuditLogs}
        initialActivityLogs={initialActivityLogs}
      />
    </div>
  );
}
