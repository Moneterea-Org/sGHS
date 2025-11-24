import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

import { RoleDetails } from "./_components/role-details";
import roleData from "./data.json";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid: roleId } = await params;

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
      <RoleDetails roleId={roleId} />
    </div>
  );
}
