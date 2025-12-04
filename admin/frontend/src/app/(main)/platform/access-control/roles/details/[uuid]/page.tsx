import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { accessControlServerService } from "@/services/access-control.server";

import { RoleDetailsPageClient } from "./_components/role-details-page-client";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid: roleId } = await params;

  // Fetch role data server-side on page load
  let initialRole = null;

  try {
    initialRole = await accessControlServerService.getRoleById(roleId);
  } catch (error) {
    console.error("Failed to fetch role server-side:", error);
    // If server-side fetch fails, initialRole will be null
    // Client-side React Query will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/platform/access-control/roles">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Roles
            </Link>
          </Button>
        </div>
      </div>
      <RoleDetailsPageClient roleId={roleId} initialRole={initialRole} />
    </div>
  );
}
