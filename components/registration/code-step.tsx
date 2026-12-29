"use client";

import { useId, useState, type FormEvent } from "react";
import { redirect, useRouter } from "next/navigation";

import { AuthButton, AuthLink } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { AuthProblem, AuthScreen } from "@/components/auth/auth-screen";
import { OfficeCard } from "@/components/registration/office-card";
import { useCountdown } from "@/hooks/use-countdown";
import { useSubmission } from "@/hooks/use-submission";
import { useVerificationCode } from "@/hooks/use-verification-code";
import { confirmCodeProblem, type CodeProblem } from "@/lib/client-registration/problems";
import { hasOpenRequest } from "@/lib/client-registration/progress";
import { clientRegistrationApi } from "@/lib/client-registration-api";
import { useRegistrationStore } from "@/stores/registration-store";

const CODE_LENGTH = 6;

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function CodeStep() {
  const router = useRouter();
  const problemId = useId();
  const phone = useRegistrationStore((state) => state.phone);
  const office = useRegistrationStore((state) => (state.invitation ? state.office : null));
  const resendIn = useCountdown(useRegistrationStore((state) => state.resendAt));
  const { saving: checking, submit } = useSubmission();
  const resending = useVerificationCode();
  const [code, setCode] = useState("");
  const [refusal, setRefusal] = useState<CodeProblem | null>(null);

  if (!phone) redirect("/register");

  const problem = refusal?.text ?? resending.problem;

  /** Шаг с кодом заменяется следующим: «Назад» в браузере не вернёт к уже использованному коду. */
  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    const result = await submit(() => clientRegistrationApi.confirmPhone(phone, code));
    if (!result) return;
    if (!result.ok) return setRefusal(confirmCodeProblem(result));
    useRegistrationStore.getState().confirmPhone(result.data);
    const registration = useRegistrationStore.getState();
    if (hasOpenRequest(registration)) router.replace("/register/status");
    else router.replace(registration.office ? "/register/profile" : "/register/city");
  };

  const changeCode = (text: string) => {
    setCode(text.replace(/\D/g, "").slice(0, CODE_LENGTH));
    setRefusal(null);
    resending.clearProblem();
  };

  const resend = () => {
    changeCode("");
    void resending.send();
  };

  return (
    <AuthScreen title="Код из SMS" subtitle={`Отправили код на ${phone}`} back="/register">
      {office ? <OfficeCard office={office} className="mt-5" /> : null}
      <form onSubmit={confirm} noValidate className={office ? "mt-3" : "mt-5"}>
        <AuthField
          look="step"
          label="Код подтверждения"
          placeholder="Введите код"
          value={code}
          onChange={(event) => changeCode(event.target.value)}
          disabled={checking}
          invalid={refusal?.kind === "invalid"}
          problemId={problem ? problemId : undefined}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
        />
        {problem ? <AuthProblem id={problemId}>{problem}</AuthProblem> : null}
        <AuthButton
          type="submit"
          disabled={code.length < CODE_LENGTH || refusal?.kind === "invalid" || refusal?.kind === "expired"}
          idle={refusal?.kind === "expired" ? "neutral" : "dim"}
          busy={checking}
          className="mt-4"
        >
          {checking ? "Проверка…" : "Подтвердить"}
        </AuthButton>
      </form>
      {resendIn > 0 && !refusal ? (
        <p className="mb-1.5 mt-2.5 text-sm tabular-nums leading-[19px] text-ui-auth-muted">Повторная отправка через {clock(resendIn)}</p>
      ) : (
        <AuthButton tone="link" onClick={resend} disabled={resending.sending} className="mt-2.5">
          Отправить код повторно
        </AuthButton>
      )}
      <AuthLink href="/register" tone="link" className="mt-2.5">
        Изменить номер
      </AuthLink>
    </AuthScreen>
  );
}
