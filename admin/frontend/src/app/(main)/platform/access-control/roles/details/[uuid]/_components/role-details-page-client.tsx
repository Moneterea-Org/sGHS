"use client";

import { RoleResponseDto } from "@/types/access-control";

import { RoleDetails } from "./role-details";

interface RoleDetailsPageClientProps {
  roleId: string;
  initialRole?: RoleResponseDto | null;
}

export function RoleDetailsPageClient({
  roleId,
  initialRole,
}: RoleDetailsPageClientProps) {
  return <RoleDetails roleId={roleId} initialRole={initialRole} />;
}

