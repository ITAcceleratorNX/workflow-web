import type { ReactNode } from "react";
import { getRoleLabel } from "@/constants/roles";

interface AccessCardProps {
  title: string;
  /** Чей это вход: организация и роль под названием продукта. */
  organizationName?: string;
  role?: string;
  children: ReactNode;
}

/** Карточка по центру экрана, пока кабинет закрыт: смена временного пароля, «Доступ приостановлен» (Figma, раздел 10). */
export function AccessCard({ title, organizationName, role, children }: AccessCardProps) {
  const owner = [organizationName, role && getRoleLabel(role)].filter(Boolean);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-ui-org-page px-4 py-8">
      <div className="flex w-full max-w-[510px] flex-col gap-[18px] rounded-xl bg-ui-org-card p-5 sm:p-8">
        <p className="text-[22px] font-bold leading-[26px] text-ui-fg">WorkFlow</p>
        {owner.length ? (
          <p className="break-words text-[15px] leading-[21px] text-ui-org-soft">
            {owner.map((part, index) => (
              <span key={index}>
                {index ? <span className="mx-3">·</span> : null}
                {part}
              </span>
            ))}
          </p>
        ) : null}
        <h1 className="text-2xl font-bold leading-[34px] text-ui-fg">{title}</h1>
        {children}
      </div>
    </main>
  );
}
