import { ReactNode } from "react";

import { cookies } from "next/headers";

import { requireAuth } from "@/middleware/auth-middleware";
import { getPreference } from "@/server/server-actions";
import { authServerService } from "@/services/auth.server";
import {
  SIDEBAR_VARIANT_VALUES,
  SIDEBAR_COLLAPSIBLE_VALUES,
  CONTENT_LAYOUT_VALUES,
  NAVBAR_STYLE_VALUES,
  type SidebarVariant,
  type SidebarCollapsible,
  type ContentLayout,
  type NavbarStyle,
} from "@/types/preferences/layout";

import { LayoutAuthWrapper } from "./_components/layout-auth-wrapper";

export default async function Layout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // Protect the entire layout (critical - must block)
  await requireAuth();

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"; // Default to true (open)

  // Fetch current staff data server-side (non-blocking - can fail gracefully)
  // This will be used as initialData for React Query on client-side
  let initialStaff = null;
  try {
    initialStaff = await authServerService.getCurrentStaff();
  } catch (error) {
    // Silently fail - client-side will handle fetching
    // This prevents blocking the entire page if auth service is slow
  }

  // Read preferences from cookies directly (no API call - fast)
  // These are already stored in cookies, just read them
  const [sidebarVariant, sidebarCollapsible, contentLayout, navbarStyle] =
    await Promise.all([
      getPreference<SidebarVariant>(
        "sidebar_variant",
        SIDEBAR_VARIANT_VALUES,
        "sidebar"
      ),
      getPreference<SidebarCollapsible>(
        "sidebar_collapsible",
        SIDEBAR_COLLAPSIBLE_VALUES,
        "icon"
      ),
      getPreference<ContentLayout>(
        "content_layout",
        CONTENT_LAYOUT_VALUES,
        "full-width"
      ),
      getPreference<NavbarStyle>("navbar_style", NAVBAR_STYLE_VALUES, "sticky"),
    ]);

  return (
    <LayoutAuthWrapper
      initialStaff={initialStaff}
      defaultOpen={defaultOpen}
      sidebarVariant={sidebarVariant}
      sidebarCollapsible={sidebarCollapsible}
      contentLayout={contentLayout}
      navbarStyle={navbarStyle}
    >
      {children}
    </LayoutAuthWrapper>
  );
}
