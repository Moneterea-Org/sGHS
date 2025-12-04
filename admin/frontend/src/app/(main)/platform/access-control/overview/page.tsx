import { accessControlServerService } from "@/services/access-control.server";
import { AccessControlPageClient } from "./_components/access-control-page-client";

export default async function AccessControlPage() {
  // Fetch all data server-side in parallel
  let initialRoles: any[] = [];
  let initialPermissions: any[] = [];
  let initialUserAssignments: any[] = [];

  try {
    const [roles, permissions, userAssignments] = await Promise.all([
      accessControlServerService.getAllRoles().catch(() => []),
      accessControlServerService.getAllPermissions().catch(() => []),
      accessControlServerService.getUserAssignments().catch(() => []),
    ]);

    initialRoles = roles;
    initialPermissions = permissions;
    initialUserAssignments = userAssignments;
  } catch (error) {
    console.error("Failed to fetch access control data server-side:", error);
    // If server-side fetch fails, initialData will be empty arrays
    // Client-side React Query will handle retry
  }

  return (
    <AccessControlPageClient
      initialRoles={initialRoles}
      initialPermissions={initialPermissions}
      initialUserAssignments={initialUserAssignments}
    />
  );
}
