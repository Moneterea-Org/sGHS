"use client";

import { InactivityWarningDialog } from "@/components/inactivity-warning-dialog";

/**
 * Client component wrapper for inactivity warning dialog
 * This is needed because the layout is a server component
 */
export function InactivityWarningWrapper() {
  return <InactivityWarningDialog />;
}

