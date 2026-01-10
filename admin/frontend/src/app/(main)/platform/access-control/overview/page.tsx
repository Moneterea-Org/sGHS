import { Suspense } from "react";
import { accessControlServerService } from "@/services/access-control.server";
import { AccessControlPageClient } from "./_components/access-control-page-client";
import { Skeleton } from "@/components/ui/skeleton";

// Loading skeleton for access control page
function AccessControlSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-96" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
      <Skeleton className="h-[500px] w-full" />
    </div>
  );
}

export default async function AccessControlPage() {
  // Fetch all data server-side in parallel (all are static/cached, so fast)
  // Using Promise.allSettled to prevent one failure from blocking others
  let initialRoles: any[] = [];
  let initialPermissions: any[] = [];
  let initialUserAssignments: any[] = [];

  try {
    const [rolesResult, permissionsResult, userAssignmentsResult] =
      await Promise.allSettled([
        accessControlServerService.getAllRoles().catch(() => []),
        accessControlServerService.getAllPermissions().catch(() => []),
        accessControlServerService.getUserAssignments().catch(() => []),
      ]);

    initialRoles =
      rolesResult.status === "fulfilled" ? rolesResult.value : [];
    initialPermissions =
      permissionsResult.status === "fulfilled" ? permissionsResult.value : [];
    initialUserAssignments =
      userAssignmentsResult.status === "fulfilled"
        ? userAssignmentsResult.value
        : [];
  } catch (error) {
    console.error("Failed to fetch access control data server-side:", error);
    // If server-side fetch fails, initialData will be empty arrays
    // Client-side React Query will handle retry
  }

  return (
    <Suspense fallback={<AccessControlSkeleton />}>
      <AccessControlPageClient
        initialRoles={initialRoles}
        initialPermissions={initialPermissions}
        initialUserAssignments={initialUserAssignments}
      />
    </Suspense>
  );
}
