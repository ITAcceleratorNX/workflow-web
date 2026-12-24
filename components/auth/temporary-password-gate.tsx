"use client";

import type { ReactNode } from "react";
import { TemporaryPasswordForm } from "@/components/auth/temporary-password-form";
import { useAuthStore } from "@/stores/useAuthStore";

/**
 * Вошли по временному паролю: на любом адресе вместо страницы открыта его смена. Сервис до смены тоже отвечает отказом,
 * поэтому страницы не монтируются и лишних запросов не шлют.
 */
export function TemporaryPasswordGate({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  return user?.must_change_password ? <TemporaryPasswordForm user={user} /> : children;
}
