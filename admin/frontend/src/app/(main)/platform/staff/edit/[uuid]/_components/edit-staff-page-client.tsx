"use client";

import { Staff } from "@/types/staff";
import { EditForm } from "./edit-form";

interface EditStaffPageClientProps {
  uuid: string;
  initialStaffDetails?: Staff | null;
}

export function EditStaffPageClient({
  uuid,
  initialStaffDetails,
}: EditStaffPageClientProps) {
  return <EditForm uuid={uuid} initialStaffDetails={initialStaffDetails} />;
}

