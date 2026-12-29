"use client";

import { redirect } from "next/navigation";
import { Check, Clock, X } from "lucide-react";

import { AuthButton, AuthLink } from "@/components/auth/auth-button";
import { AuthResultScreen } from "@/components/auth/auth-result";
import { AuthProblem } from "@/components/auth/auth-screen";
import { OfficeCard } from "@/components/registration/office-card";
import { useRegistrationStatus } from "@/hooks/use-registration-status";
import { useRegistrationStore } from "@/stores/registration-store";

export function RequestStatus() {
  const token = useRegistrationStore((state) => state.confirmation?.token);
  const status = useRegistrationStore((state) => state.request?.status);
  if (!token) redirect("/register");
  if (!status) redirect("/login");
  return status === "pending" ? <Waiting token={token} /> : <Decision approved={status === "approved"} />;
}

function Waiting({ token }: { token: string }) {
  const office = useRegistrationStore((state) => state.request?.office);
  const { checking, answered, problem, check } = useRegistrationStatus(token);
  return (
    <AuthResultScreen
      look="waiting"
      icon={Clock}
      title="Запрос отправлен"
      text={"Администратор проверит ваши данные. Проверка может занять время.\nВернитесь позже, чтобы узнать статус."}
    >
      {office ? <OfficeCard office={office} className="mt-6" /> : null}
      {problem ? <AuthProblem>{problem}</AuthProblem> : null}
      <AuthButton tone={answered ? "result" : "accent"} onClick={check} disabled={answered} busy={checking} className="mt-5">
        {answered ? "Запрос ещё на проверке" : checking ? "Проверяем…" : "Проверить статус"}
      </AuthButton>
      <AuthLink href="/login" tone="link" className="mt-2.5">
        Вернуться ко входу
      </AuthLink>
    </AuthResultScreen>
  );
}

function Decision({ approved }: { approved: boolean }) {
  const markSeen = useRegistrationStore((state) => state.markSeen);
  return approved ? (
    <AuthResultScreen place="center" icon={Check} tone="success" title="Регистрация подтверждена" text="Теперь вы можете войти в Workflow.">
      <AuthLink href="/login" onClick={markSeen} className="mt-[25px]">
        Продолжить
      </AuthLink>
    </AuthResultScreen>
  ) : (
    <AuthResultScreen place="center" icon={X} tone="danger" title="Запрос отклонён." text="Обратитесь к администрации вашего БЦ.">
      <AuthLink href="/login" onClick={markSeen} className="mt-[25px]">
        Вернуться ко входу
      </AuthLink>
    </AuthResultScreen>
  );
}
