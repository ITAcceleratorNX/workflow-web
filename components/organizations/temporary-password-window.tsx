"use client";

import { useRef, useState, type ReactNode } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice, OrganizationWindow, WindowActions, WindowValue } from "./organization-window";

interface TemporaryPasswordWindowProps {
  title: string;
  look?: "form" | "wide";
  /** Название организации или кто стал Администратором. */
  children: ReactNode;
  phone: string | null | undefined;
  /** Есть только в памяти этого окна. undefined — сервис его уже показывал. */
  password: string | undefined;
  warning?: string;
  onClose: () => void;
}

/** Доступ Администратора: телефон и временный пароль, который больше нигде не увидеть. */
export function TemporaryPasswordWindow({
  title,
  look,
  children,
  phone,
  password,
  warning = "Временный пароль показывается только один раз. Скопируйте его перед закрытием окна.",
  onClose,
}: TemporaryPasswordWindowProps) {
  return (
    <OrganizationWindow title={title} look={look}>
      {children}
      <WindowValue label="Телефон">{phone ?? "—"}</WindowValue>
      {password === undefined ? (
        <Notice tone="warning">
          Организация уже создана этой формой, и временный пароль повторно не показывается. Выдайте новый в карточке организации.
        </Notice>
      ) : (
        <PasswordToCopy password={password} warning={warning} />
      )}
      <WindowActions>
        <Button variant="org-accent" size="org" onClick={onClose} className={look === "wide" ? "w-[130px] rounded-xl" : undefined}>
          Закрыть
        </Button>
      </WindowActions>
    </OrganizationWindow>
  );
}

/** Организация, которой выдан доступ. */
export function AccessOwner({ children }: { children: ReactNode }) {
  return <p className="break-words text-lg font-semibold leading-6">{children}</p>;
}

function PasswordToCopy({ password, warning }: { password: string; warning: string }) {
  const [copy, setCopy] = useState<"none" | "done" | "failed">("none");
  // Не поле ввода: значения полей браузер восстанавливает вместе со вкладкой.
  const text = useRef<HTMLSpanElement>(null);

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopy("done");
    } catch {
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      setCopy("failed");
    }
  };

  return (
    <>
      <WindowValue
        label="Временный пароль"
        action={
          <button
            type="button"
            onClick={copyPassword}
            aria-label="Скопировать пароль"
            title="Скопировать пароль"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[7px] text-ui-org-link transition-colors hover:bg-ui-fg/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-fg/70"
          >
            <Copy className="size-[18px]" aria-hidden />
          </button>
        }
      >
        <span ref={text} translate="no" className="select-all">
          {password}
        </span>
      </WindowValue>
      <Notice tone="warning">{warning}</Notice>
      {copy === "done" ? <Notice tone="done">Пароль скопирован</Notice> : null}
      {copy === "failed" ? <Notice tone="failed">Не удалось скопировать. Пароль выделен: скопируйте его вручную.</Notice> : null}
    </>
  );
}
