"use client";

import { useEffect } from "react";
import { organizationsApi } from "@/lib/organizations-api";
import { renamed } from "@/lib/workspace";
import { useAuthStore } from "@/stores/useAuthStore";

/** Кому сервис называет организацию, с которой идёт работа. */
const ASKING_ROLES = ["manager", "admin-worker"];

/**
 * Организация в шапке. Сразу — сохранённая при входе, следом — с сервера: её могли переименовать, а у вошедших до появления
 * организаций она не сохранена.
 */
export function useOrganizationName(): string | undefined {
  const { account, workspace } = useAuthStore();
  const asks = ASKING_ROLES.includes(account?.role ?? "");

  useEffect(() => {
    if (!asks) return;
    const controller = new AbortController();
    void organizationsApi.current(controller.signal).then((result) => {
      if (!result.ok) return;
      const { id, name } = result.data;
      const { workspace, account, setWorkspace, updateUser } = useAuthStore.getState();
      const known = workspace?.organizationName ?? account?.organization?.name;
      if (known === name) return;
      if (workspace) setWorkspace(renamed(workspace, { id, name }));
      else updateUser({ organization: { id, name } });
    });
    return () => controller.abort();
  }, [asks]);

  return workspace?.organizationName ?? account?.organization?.name;
}
