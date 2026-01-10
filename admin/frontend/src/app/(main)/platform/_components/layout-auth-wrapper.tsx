"use client";

import { AppSidebar } from "@/app/(main)/platform/_components/sidebar/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useStaff } from "@/hooks/use-auth";
import {
  type SidebarVariant,
  type SidebarCollapsible,
  type ContentLayout,
  type NavbarStyle,
} from "@/types/preferences/layout";
import { AuthStaff } from "@/types/auth";

import { LayoutControls } from "./sidebar/layout-controls";
import { SearchDialog } from "./sidebar/search-dialog";
import { ThemeSwitcher } from "./sidebar/theme-switcher";
import { InactivityWarningWrapper } from "./inactivity-warning-wrapper";

interface LayoutAuthWrapperProps {
  children: React.ReactNode;
  initialStaff: AuthStaff | null;
  defaultOpen: boolean;
  sidebarVariant: SidebarVariant;
  sidebarCollapsible: SidebarCollapsible;
  contentLayout: ContentLayout;
  navbarStyle: NavbarStyle;
}

/**
 * Client component wrapper for layout
 * Handles staff data fetching with React Query (non-blocking)
 * Uses SSR initialData for instant rendering, then updates in background
 */
export function LayoutAuthWrapper({
  initialStaff,
  defaultOpen,
  sidebarVariant,
  sidebarCollapsible,
  contentLayout,
  navbarStyle,
  children,
}: LayoutAuthWrapperProps) {
  // Use React Query to fetch staff data (cached, with initialData from SSR)
  // This is non-blocking - if SSR fetch failed, client-side will handle it
  const { data: staff } = useStaff(initialStaff ?? undefined);

  return (
    <>
      {/* Preload profile image to prevent fallback flash */}
      {staff?.profileImage && (
        <link
          rel="preload"
          as="image"
          href={staff.profileImage}
          crossOrigin="anonymous"
        />
      )}
      <SidebarProvider defaultOpen={defaultOpen}>
        <AppSidebar
          variant={sidebarVariant}
          collapsible={sidebarCollapsible}
          staff={staff ?? null}
        />
        <SidebarInset
          data-content-layout={contentLayout}
          className={cn(
            "data-[content-layout=centered]:!mx-auto data-[content-layout=centered]:max-w-screen-2xl",
            // Adds right margin for inset sidebar in centered layout up to 113rem.
            // On wider screens with collapsed sidebar, removes margin and sets margin auto for alignment.
            "max-[113rem]:peer-data-[variant=inset]:!mr-2 min-[101rem]:peer-data-[variant=inset]:peer-data-[state=collapsed]:!mr-auto"
          )}
        >
          <header
            data-navbar-style={navbarStyle}
            data-sidebar-variant={sidebarVariant}
            className={cn(
              "flex h-12 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12",
              // Navbar style classes
              "data-[navbar-style=sticky]:bg-background/80 data-[navbar-style=sticky]:border-b-border/50 data-[navbar-style=sticky]:sticky data-[navbar-style=sticky]:top-0 data-[navbar-style=sticky]:z-50 data-[navbar-style=sticky]:backdrop-blur-md",
              // Sidebar variant specific adjustments
              "data-[sidebar-variant=floating]:border-l-0 data-[sidebar-variant=inset]:border-l-0 data-[sidebar-variant=sidebar]:border-l-0",
              // Ensure consistent positioning across all variants
              "relative"
            )}
          >
            <div className="flex w-full items-center justify-between px-4 lg:px-6">
              <div className="flex items-center gap-1 lg:gap-2">
                <SidebarTrigger className="-ml-1 animate-attention-pulse" />
                <Separator
                  orientation="vertical"
                  className="mx-2 data-[orientation=vertical]:h-4"
                />
                <SearchDialog />
              </div>
              <div className="flex items-center gap-2">
                <LayoutControls />
                <ThemeSwitcher />
              </div>
            </div>
          </header>
          <div className="h-full p-4 md:p-6">{children}</div>
        </SidebarInset>
        <InactivityWarningWrapper />
      </SidebarProvider>
    </>
  );
}

