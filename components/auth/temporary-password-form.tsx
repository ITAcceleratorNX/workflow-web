"use client";

import { useState } from "react";
import { AccessCard } from "@/components/auth/access-card";
import { Button } from "@/components/ui/button";
import { useTemporaryPassword } from "@/hooks/use-temporary-password";
import type { AuthUser } from "@/stores/useAuthStore";

const ERROR_ID = "temporary-password-error";

/** Первый вход: пока временный пароль не сменён, доступны только его смена и выход. */
export function TemporaryPasswordForm({ user }: { user: AuthUser }) {
  const form = useTemporaryPassword();
  const [shown, setShown] = useState(false);
  const field = { shown, onToggle: () => setShown((value) => !value), invalid: Boolean(form.error) };

  return (
    <AccessCard title="Смените временный пароль" organizationName={user.organization?.name} role={user.role}>
      <form onSubmit={form.save} className="flex flex-col gap-[18px]" noValidate>
        {/* Менеджеру паролей: к какому входу относится новый пароль. */}
        <input type="text" name="username" autoComplete="username" value={user.phone ?? ""} readOnly hidden />
        <PasswordField
          id="temporary-password-new"
          label="Новый пароль"
          value={form.newPassword}
          onChange={form.setNewPassword}
          {...field}
        />
        <PasswordField
          id="temporary-password-repeat"
          label="Повторите пароль"
          value={form.confirmPassword}
          onChange={form.setConfirmPassword}
          {...field}
        />
        {form.error ? (
          <p id={ERROR_ID} role="alert" className="text-[15px] font-medium leading-[18px] text-ui-org-error">
            {form.error}
          </p>
        ) : null}
        <p className="text-[15px] leading-[21px] text-ui-org-soft">
          Для продолжения задайте новый пароль вместо временного.
        </p>
        <Button type="submit" variant="org-accent" size="org-window" className="self-end" disabled={form.saving}>
          {form.saving ? "Сохранение…" : "Сохранить"}
        </Button>
      </form>
      <button
        type="button"
        onClick={form.leave}
        className="self-start rounded text-base font-medium leading-[19px] text-ui-org-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-fg/70"
      >
        Выйти
      </button>
    </AccessCard>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Пароль виден. Поля показывают и скрывают вместе: их сравнивают глазами. */
  shown: boolean;
  onToggle: () => void;
  invalid: boolean;
}

function PasswordField({ id, label, value, onChange, shown, onToggle, invalid }: PasswordFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-medium leading-[18px] text-ui-fg">
        {label}
      </label>
      <div className="flex h-[47px] items-center rounded-xl bg-ui-org-page focus-within:ring-1 focus-within:ring-ui-org-accent">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? ERROR_ID : undefined}
          className="h-full min-w-0 flex-1 rounded-xl bg-transparent pl-3.5 text-base font-medium text-ui-fg outline-none"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={shown ? "Скрыть пароль" : "Показать пароль"}
          className="h-full shrink-0 rounded-xl px-3.5 text-sm font-medium text-ui-org-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-fg/70"
        >
          {shown ? "Скрыть" : "Показать"}
        </button>
      </div>
    </div>
  );
}
