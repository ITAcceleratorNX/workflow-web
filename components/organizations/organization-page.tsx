import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Страница раздела «Организации»: отступы и промежутки макета. */
export function OrganizationPage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-full flex-col gap-5 bg-ui-org-page p-4 text-ui-fg md:p-8">{children}</div>;
}

export function OrganizationPanel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-[15px] border border-ui-org-line bg-ui-org-card", className)}>{children}</section>
  );
}

interface PageStateProps {
  title: string;
  action?: { label: string; onClick: () => void };
  /** Не удалось: экранный диктор прочитает сразу. */
  failed?: boolean;
}

/** Вместо данных: загрузка, ошибка, пусто. */
export function PageState({ title, action, failed = false }: PageStateProps) {
  return (
    <div role={failed ? "alert" : "status"} className="flex flex-col items-center gap-4 p-10 text-center">
      <p className="text-[19px] font-semibold leading-[23px]">{title}</p>
      {action ? (
        <Button variant="org-accent" size="org-window" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
