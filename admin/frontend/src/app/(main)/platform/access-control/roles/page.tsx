import { accessControlServerService } from "@/services/access-control.server";
import { RolesPageClient } from "./_components/roles-page-client";

export default async function RolesPage() {
  // Fetch roles data server-side on page load
  let initialRoles: any[] = [];

  try {
    initialRoles = await accessControlServerService.getAllRoles();
  } catch (error) {
    console.error("Failed to fetch roles server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <RolesPageClient initialRoles={initialRoles} />;
}
