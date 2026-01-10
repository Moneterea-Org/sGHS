import { Suspense } from "react";
import { staffServerService } from "@/services/staff.server";
import { StaffDetailsPageClient } from "./_components/staff-details-page-client";
import { Skeleton } from "@/components/ui/skeleton";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

// Loading skeleton for non-critical data
function NonCriticalDataSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[200px] w-full" />
      <Skeleton className="h-[300px] w-full" />
    </div>
  );
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  // Fetch critical data first (staff details) - blocks rendering
  let initialStaffDetails = null;
  try {
    initialStaffDetails = await staffServerService.getStaffById(uuid);
  } catch (error) {
    console.error("Failed to fetch staff details server-side:", error);
  }

  // Non-critical data (audit logs, activity logs) - can be fetched client-side
  // This allows the page to render faster with just the critical data
  let initialAuditLogs: any[] = [];
  let initialActivityLogs: any[] = [];

  // Fetch non-critical data in parallel (non-blocking)
  try {
    const [auditLogs, activityLogs] = await Promise.allSettled([
      staffServerService.getStaffAuditLogs(uuid).catch(() => []),
      staffServerService.getStaffActivityLogs(uuid).catch(() => []),
    ]);

    initialAuditLogs =
      auditLogs.status === "fulfilled" ? auditLogs.value : [];
    initialActivityLogs =
      activityLogs.status === "fulfilled" ? activityLogs.value : [];
  } catch (error) {
    // Silently fail - client-side will handle fetching
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <Suspense fallback={<NonCriticalDataSkeleton />}>
        <StaffDetailsPageClient
          uuid={uuid}
          initialStaffDetails={initialStaffDetails}
          initialAuditLogs={initialAuditLogs}
          initialActivityLogs={initialActivityLogs}
        />
      </Suspense>
    </div>
  );
}
