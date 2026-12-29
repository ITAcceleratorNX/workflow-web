import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { cn } from "@/lib/utils";

interface AuthScreenProps {
  title: string;
  subtitle?: string;
  /** Адрес предыдущего шага. Нет — экран начинается с заголовка: на этот шаг пришли по приглашению. */
  back?: string;
  /** Уйти нельзя: запрос отправляется. Место ссылки остаётся, чтобы форма не сдвинулась. */
  locked?: boolean;
  /** `form` — форма профиля: отступы по бокам больше. */
  look?: "step" | "form";
  /** На телефоне закреплено внизу экрана. */
  footer?: ReactNode;
  children: ReactNode;
}

/** Шаг регистрации: «Назад», заголовок и содержимое. На компьютере — той же колонкой посередине. */
export function AuthScreen({ title, subtitle, back, locked = false, look = "step", footer, children }: AuthScreenProps) {
  const form = look === "form";
  return (
    <main className="auth-theme min-h-dvh bg-ui-auth-canvas pt-[env(safe-area-inset-top)] text-ui-auth-fg md:pt-[8vh]">
      <div className="mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top))] w-full max-w-[420px] flex-col md:min-h-0">
        {back ? (
          <div className={cn("h-12 pt-1", form ? "px-4" : "px-3")}>
            {locked ? null : (
              <Link
                href={back}
                className="inline-flex h-11 items-center gap-1 rounded-lg pr-3 text-base font-medium leading-[21px] text-ui-auth-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-ui-auth-link active:opacity-60"
              >
                <ChevronLeft aria-hidden strokeWidth={1.9} className="size-5" />
                Назад
              </Link>
            )}
          </div>
        ) : null}
        <div
          className={cn(
            "flex-1",
            form ? "px-5 pt-1.5" : "px-4 pt-2.5",
            !back && "pt-6",
            footer ? "pb-4" : "pb-[calc(env(safe-area-inset-bottom)+24px)]",
          )}
        >
          <h1 className="text-2xl font-semibold leading-8">{title}</h1>
          {subtitle ? <p className="mt-[7px] text-[15px] leading-5 text-ui-auth-muted">{subtitle}</p> : null}
          {children}
        </div>
        {footer ? (
          <div className="sticky bottom-0 bg-ui-auth-canvas px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-2.5">{footer}</div>
        ) : null}
      </div>
    </main>
  );
}

/** Почему не получилось — под полем, к которому относится. */
export function AuthProblem({ id, className, children }: { id?: string; className?: string; children: string }) {
  return (
    <p id={id} role="alert" className={cn("mt-4 text-[15px] leading-5 text-ui-auth-danger", className)}>
      {children}
    </p>
  );
}
