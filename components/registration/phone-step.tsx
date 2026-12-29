"use client";

import { useId, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { AuthButton, AuthLink } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { AuthPrompt } from "@/components/auth/auth-prompt";
import { AuthProblem, AuthScreen } from "@/components/auth/auth-screen";
import { OfficeCard } from "@/components/registration/office-card";
import { useVerificationCode } from "@/hooks/use-verification-code";
import { formatPhone, PHONE_REGEX } from "@/lib/phone-utils";
import { useRegistrationStore } from "@/stores/registration-store";

/** Телефон — первый шаг. По приглашению над ним уже стоит выбранный БЦ. */
export function PhoneStep() {
  const router = useRouter();
  const problemId = useId();
  const phone = useRegistrationStore((state) => state.phone);
  const setPhone = useRegistrationStore((state) => state.setPhone);
  const invitation = useRegistrationStore((state) => state.invitation);
  const office = useRegistrationStore((state) => state.office);
  const { sending, problem, send, clearProblem } = useVerificationCode();
  const invited = invitation && !invitation.lost ? office : null;

  const requestCode = async (event: FormEvent) => {
    event.preventDefault();
    if (await send()) router.push("/register/code");
  };

  return (
    <AuthScreen
      title="Регистрация"
      subtitle={
        invited
          ? undefined
          : invitation
            ? "Не удалось определить БЦ. Подтвердите телефон, затем выберите город и БЦ."
            : "Введите номер телефона, чтобы получить код по SMS."
      }
      back={invited ? undefined : "/login"}
    >
      {invited ? (
        <>
          <OfficeCard office={invited} className="mt-5" />
          <AuthLink href="/register/office" tone="link" className="mt-3">
            Изменить БЦ
          </AuthLink>
        </>
      ) : null}
      <form onSubmit={requestCode} noValidate className={invited ? "mt-2.5" : "mt-5"}>
        <AuthField
          look="step"
          label="Телефон"
          placeholder="+7 XXX XXX XX XX"
          value={phone}
          onChange={(event) => {
            clearProblem();
            setPhone(formatPhone(event.target.value));
          }}
          disabled={sending}
          problemId={problem ? problemId : undefined}
          type="tel"
          name="phone"
          autoComplete="tel"
        />
        {problem ? <AuthProblem id={problemId}>{problem}</AuthProblem> : null}
        <AuthButton type="submit" disabled={!PHONE_REGEX.test(phone)} busy={sending} className="mt-4">
          {sending ? "Отправка…" : problem ? "Повторить" : "Получить код"}
        </AuthButton>
      </form>
      <div className="mt-2.5 space-y-2.5">
        {invited ? (
          <AuthPrompt question="Уже есть аккаунт?" action="Войти" href="/login" />
        ) : (
          <AuthLink href="/login" tone="link">
            Войти
          </AuthLink>
        )}
        {invitation?.lost ? (
          <AuthLink href={`/i/${encodeURIComponent(invitation.code)}`} tone="link">
            Вернуться к приглашению
          </AuthLink>
        ) : null}
      </div>
    </AuthScreen>
  );
}
