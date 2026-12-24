"use client";

import React from "react";
import { DesktopShellLayout } from "@/components/layout/DesktopShellLayout";
import { OrganizationBadge } from "@/components/organizations/organization-badge";
import { OrganizationSwitcher } from "@/components/organizations/organization-switcher";
import { ShellWorkspace } from "@/components/organizations/workspace-bar";
import type { AdminManagerRole } from "@/constants/roles";
import {
  DESKTOP_SIDEBAR_STORAGE_KEYS,
  getRoleLabel,
  getRoleProfileHref,
  getRoleRequestsNotificationPath,
} from "@/constants/roles";
import { useAdminManagerDesktopSidebarNav } from "@/hooks/use-desktop-sidebar-nav";
import { useOrganizationName } from "@/hooks/use-organization-name";
import { useAuthStore } from "@/stores/useAuthStore";

export interface RoleDesktopShellProps {
  role: AdminManagerRole;
  children: React.ReactNode;
  /** Optional right column (e.g. NotificationsSidebar) */
  rightSlot?: React.ReactNode;
}

/** Меню — роли, в которой человек работает, а шапка — его самого: в панели Администратора это Руководитель. */
export function RoleDesktopShell({ role, children, rightSlot }: RoleDesktopShellProps) {
  const accountRole = useAuthStore(({ account }) => account?.role);
  const organizationName = useOrganizationName();
  const sidebarItems = useAdminManagerDesktopSidebarNav(role);
  const Organization = accountRole === "manager" ? OrganizationSwitcher : OrganizationBadge;

  return (
    <DesktopShellLayout
      sidebarStorageKey={DESKTOP_SIDEBAR_STORAGE_KEYS.admin}
      sidebarSubtitle="Система управления"
      sidebarItems={sidebarItems}
      headerRole={getRoleLabel(accountRole)}
      profileHref={getRoleProfileHref(role)}
      requestsPathForNotification={getRoleRequestsNotificationPath(role)}
      organization={organizationName ? <Organization name={organizationName} /> : null}
      frame={(content) => <ShellWorkspace>{content}</ShellWorkspace>}
      rightSlot={rightSlot}
    >
      {children}
    </DesktopShellLayout>
  );
}
