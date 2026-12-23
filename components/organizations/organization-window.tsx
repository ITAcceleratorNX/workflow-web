"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface OrganizationWindowProps {
  title: string;
  /** Клавиша Esc. Без него окно закрывает только его кнопка. */
  onEscape?: () => void;
  children: ReactNode;
}

/** Окно раздела «Организации». Щелчок мимо его не закрывает: введённое и временный пароль не должны пропасть случайно. */
export function OrganizationWindow({ title, onEscape, children }: OrganizationWindowProps) {
  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/[0.62]"
        aria-describedby={undefined}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          onEscape?.();
        }}
        onInteractOutside={(event) => event.preventDefault()}
        className="max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[510px] gap-[17px] overflow-y-auto rounded-[18px] border-ui-fg/[0.08] bg-ui-org-card p-[26px] text-ui-fg shadow-2xl sm:rounded-[18px]"
      >
        <DialogTitle className="text-[22px] font-semibold leading-[29px] tracking-normal">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** globals.css даёт полям 16 px, чтобы iPhone не приближал страницу. С мышью это не нужно: размер — из макета. */
export const DESKTOP_INPUT_TEXT = "[@media(pointer:fine)]:!text-sm";

const LABEL = "text-sm font-medium leading-[19px]";
const BOX = "h-11 rounded-[9px] border border-ui-fg/[0.08] bg-ui-org-page text-sm leading-[19px]";

interface WindowFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "onChange"> {
  label: string;
  error?: string;
  onChange: (value: string) => void;
}

/** Поле формы: подпись, рамка, ошибка под ней. */
export function WindowField({ label, error, onChange, ...input }: WindowFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input
        id={id}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(BOX, DESKTOP_INPUT_TEXT, "w-full px-3 outline-none focus-visible:border-ui-org-accent read-only:opacity-60")}
        {...input}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium leading-[17px] text-ui-org-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** То же поле, но только для чтения: значение можно выделить. `action` — кнопка внутри рамки. */
export function WindowValue({ label, action, children }: { label: string; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[7px]" role="group" aria-labelledby={id}>
      <span id={id} className={LABEL}>
        {label}
      </span>
      <div className={cn(BOX, "flex items-center gap-2 pl-3 pr-[3px]")}>
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {action}
      </div>
    </div>
  );
}

const NOTICE_TONES = {
  warning: "rounded-[10px] bg-ui-org-warning-soft font-medium text-ui-org-link leading-[19px] text-sm",
  failed: "rounded-xl bg-ui-org-failed-soft text-ui-org-failed text-[15px] leading-[21px]",
  done: "rounded-xl bg-ui-org-done-soft text-ui-org-done text-[15px] leading-[21px]",
} as const;

/** Сообщение внутри окна. */
export function WindowNotice({ tone, children }: { tone: keyof typeof NOTICE_TONES; children: ReactNode }) {
  return (
    <p role={tone === "failed" ? "alert" : tone === "done" ? "status" : undefined} className={cn("p-3.5", NOTICE_TONES[tone])}>
      {children}
    </p>
  );
}

export function WindowActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-3">{children}</div>;
}
