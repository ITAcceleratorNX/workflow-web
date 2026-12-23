"use client";

import React from "react";
import { signOut } from "@/lib/session";
import { useIsDesktop } from "@/hooks/use-media-query";
import { useDesktopSidebarCollapsed } from "@/hooks/use-desktop-sidebar";
import Header from "@/app/header/Header";
import {
  DesktopSidebar,
  type DesktopSidebarItem,
} from "@/components/layout/DesktopSidebar";
import type { DesktopSidebarStorageKey } from "@/constants/roles";
import { cn } from "@/lib/utils";

export interface DesktopShellLayoutProps {
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
  sidebarStorageKey: DesktopSidebarStorageKey;
  sidebarTitle?: string;
  sidebarSubtitle?: string;
  sidebarItems: DesktopSidebarItem[];
  headerRole: string;
  profileHref: string;
  requestsPathForNotification: string;
  /** С какой организацией идёт работа: плашка в шапке. */
  organization?: React.ReactNode;
  /** Обёртка содержимого каждой страницы, например с баннером над ним. */
  frame?: (content: React.ReactNode) => React.ReactNode;
  shellClassName?: string;
}

export function DesktopShellLayout({
  children,
  rightSlot,
  sidebarStorageKey,
  sidebarTitle = "WorkFlow",
  sidebarSubtitle,
  sidebarItems,
  headerRole,
  profileHref,
  requestsPathForNotification,
  organization,
  frame,
  shellClassName,
}: DesktopShellLayoutProps) {
  const isDesktop = useIsDesktop();
  const { collapsed: sidebarCollapsed, toggle: handleSidebarToggle } =
    useDesktopSidebarCollapsed(sidebarStorageKey);

  if (!isDesktop) {
    return <>{children}</>;
  }

  return (
    <div
      className={cn(
        "min-h-screen flex bg-[#1A1A1A]",
        shellClassName
      )}
    >
      <DesktopSidebar
        title={sidebarTitle}
        subtitle={sidebarSubtitle}
        items={sidebarItems}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleSidebarToggle}
      />
      <div
        className={cn(
          "flex-1 flex flex-col min-w-0 transition-[margin] duration-200 ease-in-out",
          sidebarCollapsed ? "md:ml-[4.25rem]" : "md:ml-60"
        )}
      >
        <Header
          handleLogout={() => void signOut()}
          role={headerRole}
          variant="dark"
          profileHref={profileHref}
          requestsPathForNotification={requestsPathForNotification}
          organization={organization}
        />
        <div className="flex-1 flex min-h-0">
          <main className="flex-1 overflow-auto min-h-0 bg-[#1A1A1A] desktop-main-content">
            {frame ? frame(children) : children}
          </main>
          {rightSlot && (
            <aside className="hidden lg:flex w-80 shrink-0 border-l border-white/10 overflow-auto">
              {rightSlot}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
