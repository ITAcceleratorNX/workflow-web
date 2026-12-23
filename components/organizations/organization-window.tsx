"use client";

import { useId, useRef, type ComponentProps, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Виды окна в макете: форма, широкая форма замены, вопрос перед действием. */
const LOOKS = {
  form: {
    overlay: "bg-black/[0.62]",
    window: "max-w-[510px] gap-[17px] border-ui-fg/[0.08] p-[26px]",
    title: "text-[22px] font-semibold leading-[29px]",
    text: "text-sm leading-[19px] text-ui-org-muted",
  },
  wide: {
    overlay: "bg-black/[0.62]",
    window: "max-w-[560px] gap-[17px] border-ui-fg/[0.08] p-[26px]",
    title: "text-[22px] font-semibold leading-[29px]",
    text: "text-sm leading-[19px] text-ui-org-muted",
  },
  question: {
    overlay: "bg-black/60",
    window: "max-w-[536px] gap-[18px] border-0 p-7",
    title: "text-[23px] font-bold leading-[33px]",
    text: "text-base leading-[23px] text-ui-org-soft",
  },
} as const;

interface OrganizationWindowProps {
  title: string;
  look?: keyof typeof LOOKS;
  /** Пояснение под заголовком: диктор читает его вместе с ним. */
  text?: string;
  /** Клавиша Esc. Без него окно закрывает только его кнопка. */
  onEscape?: () => void;
  children: ReactNode;
}

/** Окно раздела «Организации». Щелчок мимо его не закрывает: введённое и временный пароль не должны пропасть случайно. */
export function OrganizationWindow({ title, look = "form", text, onEscape, children }: OrganizationWindowProps) {
  const style = LOOKS[look];
  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        overlayClassName={style.overlay}
        {...(text ? {} : { "aria-describedby": undefined })}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          onEscape?.();
        }}
        onInteractOutside={(event) => event.preventDefault()}
        className={cn(
          "max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] overflow-y-auto outline-none focus-visible:outline-none rounded-[18px] bg-ui-org-card text-ui-fg shadow-2xl sm:rounded-[18px]",
          style.window,
        )}
      >
        <DialogTitle className={cn("break-words tracking-normal", style.title)}>{title}</DialogTitle>
        {text ? <DialogDescription className={cn("break-words", style.text)}>{text}</DialogDescription> : null}
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Форма окна. После отказа фокус — в первом поле с ошибкой, а без такого поля на главной кнопке: можно сразу повторить. */
export function WindowForm({ onSubmit, children }: { onSubmit: () => Promise<void>; children: ReactNode }) {
  const element = useRef<HTMLFormElement>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit();
    requestAnimationFrame(() => {
      const form = element.current;
      const target = form?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form?.querySelector<HTMLElement>('[type="submit"]');
      target?.focus();
    });
  };
  return (
    <form ref={element} onSubmit={submit} noValidate className="flex min-w-0 flex-col [gap:inherit]">
      {children}
    </form>
  );
}

/** globals.css даёт полям 16 px, чтобы iPhone не приближал страницу. С мышью это не нужно: размер — из макета. */
export const DESKTOP_INPUT_TEXT = "[@media(pointer:fine)]:!text-sm";

const LABEL = "text-sm font-medium leading-[19px]";
export const FIELD_BOX = "h-11 rounded-[9px] border border-ui-fg/[0.08] bg-ui-org-page text-sm leading-[19px]";
/** Поля «Нового аккаунта» в макете выше обычных. */
const TALL_FIELD = {
  label: "leading-[17px]",
  input: "h-12 rounded-xl border-ui-org-line px-3.5 text-[15px] [@media(pointer:fine)]:!text-[15px]",
} as const;

interface FieldFrameProps {
  label: string;
  labelClassName?: string;
  error?: string;
  /** `attributes` — id и связи с подписью и ошибкой для самого поля. */
  children: (attributes: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}

/** Подпись, поле и ошибка под ним. */
export function FieldFrame({ label, labelClassName, error, children }: FieldFrameProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className={cn(LABEL, labelClassName)}>
        {label}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined })}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium leading-[17px] text-ui-org-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface WindowFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "onChange"> {
  label: string;
  error?: string;
  tall?: boolean;
  onChange: (value: string) => void;
}

/** Поле ввода в окне. */
export function WindowField({ label, error, tall = false, onChange, ...input }: WindowFieldProps) {
  return (
    <FieldFrame label={label} labelClassName={tall ? TALL_FIELD.label : undefined} error={error}>
      {(attributes) => (
        <input
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            FIELD_BOX,
            DESKTOP_INPUT_TEXT,
            "w-full px-3 outline-none focus-visible:border-ui-org-accent read-only:opacity-60",
            tall && TALL_FIELD.input,
          )}
          {...attributes}
          {...input}
        />
      )}
    </FieldFrame>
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
      <div className={cn(FIELD_BOX, "flex items-center gap-2 pl-3 pr-[3px]")}>
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {action}
      </div>
    </div>
  );
}

const NOTICE_TONES = {
  warning: "rounded-[10px] bg-ui-org-warning-soft text-sm font-medium leading-[19px] text-ui-org-link",
  added: "rounded-[10px] bg-ui-org-success-soft text-sm font-medium leading-[19px] text-ui-org-success",
  failed: "rounded-xl bg-ui-org-failed-soft text-ui-org-failed text-[15px] leading-[21px]",
  done: "rounded-xl bg-ui-org-done-soft text-ui-org-done text-[15px] leading-[21px]",
} as const;

interface NoticeProps extends Omit<ComponentProps<"p">, "role" | "className"> {
  tone: keyof typeof NOTICE_TONES;
}

/** Сообщение в окне или под карточкой. */
export function Notice({ tone, ...props }: NoticeProps) {
  return (
    <p
      role={tone === "failed" ? "alert" : tone === "warning" ? undefined : "status"}
      className={cn("break-words p-3.5", NOTICE_TONES[tone])}
      {...props}
    />
  );
}

export function WindowActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-3">{children}</div>;
}

/** Кнопки окна в макете: у формы, у вопроса и у вопроса об опасном действии. */
const SUBMIT_LOOKS = {
  form: { size: "org", cancel: "org-neutral", submit: "org-accent", className: undefined },
  question: { size: "org-window", cancel: "org-raised", submit: "org-accent", className: undefined },
  danger: { size: "org-window", cancel: "org-raised", submit: "org-danger", className: "bg-ui-org-block-confirm" },
} as const;

interface WindowSubmitProps {
  label: string;
  /** Вместо `label`, пока ждём ответ: «Создание…». */
  savingLabel: string;
  saving: boolean;
  /** Отправлять пока нечего или нельзя. */
  disabled?: boolean;
  look?: keyof typeof SUBMIT_LOOKS;
  /** Для главной кнопки: например, её ширина в макете. */
  className?: string;
  onCancel: () => void;
}

/** «Отмена» и главная кнопка окна. Пока ждём ответ, остаётся одна серая: ни отменить, ни отправить второй раз. */
export function WindowSubmit({ label, savingLabel, saving, disabled = false, look = "form", className, onCancel }: WindowSubmitProps) {
  const style = SUBMIT_LOOKS[look];
  return (
    <WindowActions>
      {saving ? null : (
        <Button type="button" variant={style.cancel} size={style.size} onClick={onCancel}>
          Отмена
        </Button>
      )}
      {saving || disabled ? (
        <Button
          type="submit"
          size="org-window"
          disabled
          className="select-none bg-ui-org-line font-semibold text-ui-org-disabled disabled:opacity-100"
        >
          {saving ? savingLabel : label}
        </Button>
      ) : (
        <Button type="submit" variant={style.submit} size={style.size} className={cn(style.className, className)}>
          {label}
        </Button>
      )}
    </WindowActions>
  );
}
