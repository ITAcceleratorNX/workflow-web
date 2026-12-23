"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getRoleBasePath, isRequestGroupsRole } from "@/constants/roles";
import { useIsDesktop } from "@/hooks/use-media-query";
import { useAuthStore } from "@/stores/useAuthStore";

/**
 * Раскладка раздела роли: ждёт гидрации стора. Кто не вошёл, уходит на /login, а вошедшего в чужом разделе ждёт свой:
 * так «Назад» из панели Администратора не завершает сеанс Руководителя. `ready` — можно рисовать раздел.
 */
export function useRoleGuard(isAllowed: (role: string) => boolean) {
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const isDesktop = useIsDesktop();
  const [hydrated, setHydrated] = useState(false);
  const allowed = !!user && isAllowed(user.role);
  const ownSection = user && isRequestGroupsRole(user.role) ? getRoleBasePath(user.role) : null;

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || allowed) return;
    if (ownSection) {
      router.replace(ownSection);
      return;
    }
    clearAuth();
    router.push("/login");
  }, [hydrated, allowed, ownSection, router, clearAuth]);

  return { ready: hydrated && allowed, user, isDesktop, hydrated };
}
