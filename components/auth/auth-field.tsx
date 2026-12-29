"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** `step` — единственное поле шага: телефон, код. `form` — поле формы входа и профиля. */
  look?: "step" | "form";
  invalid?: boolean;
  /** Почему поле не принято: сообщение стоит ниже, экранный диктор читает его вместе с полем. */
  problemId?: string;
  /** Справа от подписи: «Забыли пароль?». */
  labelAction?: ReactNode;
  /** Внутри поля справа: «Показать». */
  action?: ReactNode;
}

export function AuthField({ label, look = "form", invalid = false, problemId, labelAction, action, className, ...input }: AuthFieldProps) {
  const id = useId();
  const form = look === "form";
  return (
    <div className={cn("flex flex-col gap-[7px]", className)}>
      <div className="flex items-center justify-between gap-3">
        <AuthLabel htmlFor={id} look={look}>
          {label}
        </AuthLabel>
        {labelAction}
      </div>
      <div
        className={cn(
          "flex items-center border transition-colors focus-within:border-ui-auth-link",
          form ? "h-11 rounded-lg border-ui-auth-form-line bg-ui-auth-form" : "h-[46px] rounded-[9px] border-ui-auth-field bg-ui-auth-field",
          invalid && "border-[1.5px] border-ui-auth-danger focus-within:border-ui-auth-danger",
        )}
      >
        <input
          autoCorrect="off"
          {...input}
          id={id}
          aria-invalid={invalid}
          aria-describedby={problemId}
          className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-ui-auth-fg caret-ui-auth-link outline-none placeholder:text-ui-auth-placeholder"
        />
        {action}
      </div>
    </div>
  );
}

export function AuthLabel({ look = "form", htmlFor, children }: { look?: "step" | "form"; htmlFor?: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className={look === "form" ? "text-base font-medium leading-[21px]" : "text-sm font-medium leading-[19px]"}>
      {children}
    </label>
  );
}
