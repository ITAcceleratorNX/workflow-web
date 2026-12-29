"use client";

import { useId } from "react";
import Link from "next/link";

import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { AuthPrompt } from "@/components/auth/auth-prompt";
import { AuthProblem } from "@/components/auth/auth-screen";
import type { UseLoginResult } from "@/hooks/use-login";

type LoginFormMobileProps = Pick<
  UseLoginResult,
  | "phone"
  | "password"
  | "phoneError"
  | "passwordError"
  | "formError"
  | "loading"
  | "handlePhoneChange"
  | "handlePasswordChange"
  | "handleLogin"
  | "startRegistration"
  | "handleGuestLogin"
>;

const QUIET = "flex min-h-10 w-full items-center justify-center text-sm leading-[21px] text-ui-auth-placeholder active:opacity-60";

/** Вход с телефона — тот же экран, что app/login/index.tsx в workflow-mobile. */
export function LoginFormMobile({
  phone,
  password,
  phoneError,
  passwordError,
  formError,
  loading,
  handlePhoneChange,
  handlePasswordChange,
  handleLogin,
  startRegistration,
  handleGuestLogin,
}: LoginFormMobileProps) {
  const id = useId();
  const phoneProblem = phoneError ? `${id}-phone` : undefined;
  const passwordProblem = passwordError ? `${id}-password` : undefined;

  return (
    // В макете заголовок стоит на шестой части экрана: на низком он поднимается вместе с формой.
    <main className="auth-theme flex min-h-dvh flex-col bg-ui-auth-canvas px-5 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-[calc(env(safe-area-inset-top)+17dvh)] text-ui-auth-fg">
      <h1 id={`${id}-title`} className="text-[28px] font-semibold leading-[37px]">
        Вход в Workflow
      </h1>
      <form
        aria-labelledby={`${id}-title`}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleLogin();
        }}
      >
        <AuthField
          label="Номер телефона"
          placeholder="+7 XXX XXX XX XX"
          value={phone}
          onChange={handlePhoneChange}
          invalid={!!phoneError}
          problemId={phoneProblem}
          type="tel"
          name="phone"
          autoComplete="username"
          className="mt-[38px]"
        />
        {phoneError ? (
          <AuthProblem id={phoneProblem} className="mt-2">
            {phoneError}
          </AuthProblem>
        ) : null}
        <AuthField
          label="Пароль"
          placeholder="• • • • • • • •"
          value={password}
          onChange={handlePasswordChange}
          invalid={!!passwordError}
          problemId={passwordProblem}
          type="password"
          name="password"
          autoComplete="current-password"
          labelAction={
            <Link href="/reset-password" className="-my-3 rounded-lg py-3 text-sm font-medium leading-[18px] text-ui-auth-link active:opacity-60">
              Забыли пароль?
            </Link>
          }
          className="mt-7"
        />
        {passwordError ? (
          <AuthProblem id={passwordProblem} className="mt-2">
            {passwordError}
          </AuthProblem>
        ) : null}
        {formError ? <AuthProblem>{formError}</AuthProblem> : null}
        <AuthButton type="submit" busy={loading} className="mt-6 rounded-lg text-base">
          {loading ? "Вход…" : "Войти"}
        </AuthButton>
      </form>
      <AuthPrompt question="Нет аккаунта?" action="Зарегистрироваться" href="/register" onClick={startRegistration} className="mt-[17px]" />
      <div className="mt-auto pt-6">
        <button type="button" onClick={handleGuestLogin} className={QUIET}>
          Открыть демо-режим
        </button>
        <Link href="/privacy" className={QUIET}>
          Политика конфиденциальности
        </Link>
      </div>
    </main>
  );
}
