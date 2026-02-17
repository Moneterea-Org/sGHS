"use client";

import { Staff } from "@/types/staff";
import { AuditLogPayload } from "@/types/auditlogs";
import { StaffDetails } from "./details";

interface StaffDetailsPageClientProps {
  uuid: string;
  initialStaffDetails?: Staff | null;
  initialAuditLogs?: AuditLogPayload[];
  initialActivityLogs?: any[];
}

export function StaffDetailsPageClient({
  uuid,
  initialStaffDetails,
  initialAuditLogs,
  initialActivityLogs,
}: StaffDetailsPageClientProps) {
  return (
    <StaffDetails
      uuid={uuid}
      initialStaffDetails={initialStaffDetails}
      initialAuditLogs={initialAuditLogs}
      initialActivityLogs={initialActivityLogs}
    />
  );
}

