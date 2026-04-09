"use client";

import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@cms/ui/components/ui/sidebar";
import { Separator } from "@cms/ui/components/ui/separator";

import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { DashboardBreadcrumb } from "./dashboard-breadcrumb";
import { ThemeToggle } from "@cms/ui/components/ui/theme-toggle";
import { AppIcon } from "../common/AppIcon";
import { WorkspaceSwitcher } from "./workspace-switcher";
import type { DashboardLayoutProps } from "./types";

export interface DashboardLayoutComponentProps extends DashboardLayoutProps {
  profileRoute: string;
  /** Whether to show the Profile item in the user popover. Defaults to true. */
  showProfile?: boolean;
  /**
   * Optional custom logout handler
   * If provided, this will be used instead of the SDK's signOut
   * Otherwise, the SDK's signOut will be used (which triggers onSignOut callback in SaaSProvider)
   */
  onLogout?: () => Promise<void>;
  sidebarClassName?: string;
  contentClassName?: string;
}

export function DashboardLayout({
  menuItems,
  breadcrumbExcludeSegments = [],
  showTeamSwitcher = false,
  brand,
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  className,
  sidebarClassName,
  contentClassName,
  showProfile,
  onLogout,
}: DashboardLayoutComponentProps) {
  return (
    <SidebarProvider>
      <Sidebar variant="inset" className={sidebarClassName}>
        {/* ── Sidebar header with branded gradient ── */}
        <SidebarHeader className="border-sidebar-border/60 border-b pb-0">
          {brand && (
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild>
                  <Link href={brand.href} className="flex items-center gap-2.5 py-1">
                    {/* Brand icon */}
                    <div className="overflow-hidden rounded-xl shadow-md shadow-indigo-500/30">
                      <AppIcon size="xs" />
                    </div>
                    <div className="flex flex-col leading-none">
                      <span
                        className="text-sm font-bold"
                        style={{
                          background: "linear-gradient(90deg, #4F46E5, #0891B2)",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          backgroundClip: "text",
                        }}
                      >
                        {brand.text}
                      </span>
                      <span className="text-muted-foreground/70 text-[10px] font-medium tracking-wide">Studio</span>
                    </div>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          )}
        </SidebarHeader>

        <SidebarContent>
          {showTeamSwitcher && (
            <div className="border-sidebar-border/60 border-b px-2 py-2">
              <WorkspaceSwitcher />
            </div>
          )}
          <NavMain items={menuItems} />
        </SidebarContent>

        <SidebarFooter className="border-sidebar-border/60 border-t">
          <ThemeToggle />
          <NavUser showProfile={showProfile} onLogout={onLogout} />
        </SidebarFooter>
      </Sidebar>

      {/* ── Main content area ── */}
      <SidebarInset className={contentClassName || "flex h-[calc(100dvh-theme(spacing.14))] flex-col overflow-hidden"}>
        {/* Top header bar */}
        <header className="mk-nav-blur border-border/60 sticky top-0 z-10 flex shrink-0 items-center gap-1.5 border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground -ml-1 transition-colors" />
            <Separator orientation="vertical" className="mr-1 h-4 opacity-50" />
            <DashboardBreadcrumb excludeSegments={breadcrumbExcludeSegments} />
          </div>
          {/* Subtle top gradient line */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
            style={{
              background: "linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.25) 50%, transparent 100%)",
            }}
          />
        </header>

        <div className="@container relative flex flex-1 flex-col overflow-y-auto has-[.isolate-scroll]:overflow-hidden">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
