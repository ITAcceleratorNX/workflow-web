"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { create } from "zustand";
import { useMediaQueryResolved } from "@/hooks/use-media-query";
import { DESKTOP_MEDIA_QUERY } from "@/lib/breakpoints";
import { useAuthStore } from "@/stores/useAuthStore";
import { AdminPanelBanner } from "./admin-panel-banner";
import { OrganizationSwitcher } from "./organization-switcher";

/** Сколько оболочек с шапкой сейчас на экране. */
const useShells = create<{ mounted: number }>()(() => ({ mounted: 0 }));

/**
 * Содержимое страницы внутри оболочки. В панели Администратора над ним баннер, а страница занимает оставшуюся высоту;
 * без панели обёртки не участвуют в разметке.
 */
export function ShellWorkspace({ children }: { children: ReactNode }) {
  const inPanel = useAuthStore(({ workspace }) => workspace?.adminPanel ?? false);

  useLayoutEffect(() => {
    useShells.setState(({ mounted }) => ({ mounted: mounted + 1 }));
    return () => useShells.setState(({ mounted }) => ({ mounted: mounted - 1 }));
  }, []);

  // По макету между баннером и содержимым 20 px. У страниц свой отступ сверху 32 px, а у страниц с полосой заголовка 12 px.
  return (
    <div className={inPanel ? "flex h-full flex-col" : "contents"}>
      {inPanel && (
        <div className="relative z-[1] -mb-3 shrink-0 px-8 pt-8 has-[+*_[data-title-bar]]:mb-2">
          <AdminPanelBanner />
        </div>
      )}
      <div className={inPanel ? "min-h-0 flex-1" : "contents"}>{children}</div>
    </div>
  );
}

/**
 * Над страницами без шапки — на узком экране это все, на широком «Создать заявку»: в чужой организации видно, с кем идёт
 * работа и как вернуться. Со своей организацией там ничего не меняется.
 */
export function WorkspaceBar() {
  const workspace = useAuthStore((state) => state.workspace);
  const underHeader = useShells(({ mounted }) => mounted > 0);
  const { resolved } = useMediaQueryResolved(DESKTOP_MEDIA_QUERY);
  if (!workspace || underHeader || !resolved) return null;

  return (
    <div className="bg-background px-4 py-2">
      {workspace.adminPanel ? (
        <AdminPanelBanner />
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 text-sm font-medium text-muted-foreground">Рабочая организация</span>
          <OrganizationSwitcher name={workspace.organizationName} />
        </div>
      )}
    </div>
  );
}
