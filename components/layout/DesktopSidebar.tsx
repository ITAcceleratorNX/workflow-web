"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PanelLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatRequestActionBadge, requestActionBadgeLabel } from "@/lib/request-action-count";

export interface DesktopSidebarItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  isActive: boolean;
  /** Сколько заявок ждут действия пользователя; бейдж скрыт при 0. */
  badgeCount?: number;
}

interface DesktopSidebarProps {
  title: string;
  subtitle?: string;
  items: DesktopSidebarItem[];
  className?: string;
  /** Свёрнут ли сайдбар (только иконки) */
  collapsed?: boolean;
  /** Переключить свёрнутое состояние */
  onToggleCollapse?: () => void;
}

export function DesktopSidebar({
  title,
  subtitle,
  items,
  className,
  collapsed = false,
  onToggleCollapse,
}: DesktopSidebarProps) {
  return (
    <aside
      className={cn(
        "hidden md:flex flex-col shrink-0 fixed left-0 top-0 h-screen z-20 bg-[#1C1C1C] border-r border-white/[0.08] transition-[width] duration-200 ease-in-out overflow-hidden",
        collapsed ? "w-[4.25rem]" : "w-60",
        className
      )}
    >
      {/* h-16 + border-b, как у Header: нижняя граница продолжает линию верхней панели. */}
      <div
        className={cn(
          "box-content h-16 border-b border-white/[0.08] flex shrink-0",
          collapsed ? "items-center justify-center px-3" : "flex-col justify-center gap-0.5 px-4"
        )}
      >
        {collapsed ? (
          <span className="font-bold text-sm text-white">
            {title?.[0] ?? "W"}
            {title?.[1] ?? "F"}
          </span>
        ) : (
          <>
            <span className="truncate text-[17px] font-bold leading-5 text-white">{title}</span>
            {subtitle && <p className="truncate text-[11px] leading-[13px] text-white/[0.55]">{subtitle}</p>}
          </>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto overflow-x-hidden pt-3.5 pb-2 min-h-0 custom-scrollbar-dark">
        <ul
          className={cn(
            "space-y-1",
            collapsed ? "px-2 flex flex-col items-center" : "px-2.5"
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const badge = formatRequestActionBadge(item.badgeCount);
            return (
              <li key={item.key} className={cn("w-full", collapsed && "flex justify-center")}>
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-label={
                    badge && item.badgeCount
                      ? `${item.label}. ${requestActionBadgeLabel(item.badgeCount)}`
                      : undefined
                  }
                  className={cn(
                    "flex items-center rounded-[10px] text-sm leading-[17px] transition-colors",
                    collapsed
                      ? "justify-center w-10 h-10 mx-auto"
                      : "h-[38px] gap-3 px-3",
                    item.isActive
                      ? "bg-[#E85D2B] text-white"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <span className="relative flex shrink-0">
                    <Icon className={cn("size-[18px] shrink-0", !item.isActive && "opacity-75")} strokeWidth={1.7} />
                    {badge && collapsed && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E85D2B] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-[#1C1C1C]"
                      >
                        {badge}
                      </span>
                    )}
                  </span>
                  {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
                  {badge && !collapsed && (
                    <span
                      aria-hidden
                      className={cn(
                        "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none",
                        item.isActive ? "bg-white text-[#E85D2B]" : "bg-[#E85D2B] text-white"
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? "Развернуть меню" : "Свернуть меню"}
          aria-label={collapsed ? "Развернуть меню" : "Свернуть меню"}
          className="flex h-[47px] shrink-0 items-center justify-center border-t border-white/[0.08] text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
        >
          <PanelLeft className="size-[18px]" strokeWidth={1.7} aria-hidden />
        </button>
      )}
    </aside>
  );
}
