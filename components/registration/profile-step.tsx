"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";

import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { AuthProblem, AuthScreen } from "@/components/auth/auth-screen";
import { OfficeCard } from "@/components/registration/office-card";
import { useOfficeCatalog } from "@/components/registration/registration-steps";
import { SelectField, SelectFieldFailed } from "@/components/registration/select-field";
import { useRegistrationForm } from "@/hooks/use-registration-form";
import type { SubmitProblem } from "@/lib/client-registration/problems";
import { OTHER_COMPANY, ROLE_OPTIONS } from "@/lib/client-registration/profile";
import { confirmedToken } from "@/lib/client-registration/progress";
import type { RegistrationOffice } from "@/lib/client-registration/types";
import { cn } from "@/lib/utils";
import { useRegistrationStore } from "@/stores/registration-store";

export function ProfileStep() {
  const token = useRegistrationStore(confirmedToken);
  const office = useRegistrationStore((state) => state.office);
  if (!token || !office) redirect("/register");
  return <ProfileForm token={token} office={office} />;
}

/** Что делает кнопка под сообщением: форма уже заполнена, поэтому отправка заменяется выходом из положения. */
const NEXT_ACTION: Record<SubmitProblem["next"], string> = {
  edit: "Отправить запрос",
  retry: "Повторить",
  office: "Выбрать другой БЦ",
  phone: "Подтвердить номер",
};

const GROUP = {
  client: { label: "Компания", hint: "Выберите компанию" },
  executor: { label: "Категория услуг", hint: "Выберите категорию" },
};

/** Компании можно не найти и выбрать «Другое», а без категорий исполнителю выбирать нечего. */
const NOTHING_TO_CHOOSE = "В этом БЦ пока нет категорий";

function ProfileForm({ token, office }: { token: string; office: RegistrationOffice }) {
  const router = useRouter();
  const problemId = useId();
  const phone = useRegistrationStore((state) => state.phone);
  const { reload: reloadOffices } = useOfficeCatalog();
  const { profile, change, group, groups, ready, sending, problem, send } = useRegistrationForm(token, office);
  const [shown, setShown] = useState(false);

  const next = problem?.next ?? "edit";
  const nothingToChoose = groups.options.length === 0;
  const act = (event: FormEvent) => {
    event.preventDefault();
    if (next === "phone") return router.push("/register");
    if (next !== "office") return void send();
    reloadOffices();
    router.push("/register/office");
  };
  const passwordInput = {
    type: shown ? "text" : "password",
    disabled: sending,
    autoCapitalize: "none",
    autoComplete: "new-password",
    className: "mt-4",
  };

  return (
    <AuthScreen title="Регистрация" look="form" back="/register/office" locked={sending}>
      <form onSubmit={act} noValidate>
        <AuthField label="Номер телефона" value={phone} readOnly name="phone" autoComplete="username" className="mt-4" />
        <AuthField
          label="ФИО"
          placeholder="Ахметов Айдос Ерланұлы"
          value={profile.fullName}
          onChange={(event) => change({ fullName: event.target.value })}
          disabled={sending}
          name="name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={255}
          className="mt-4"
        />
        <div className="mt-[21px] flex items-center justify-between gap-3 text-[15px] font-medium leading-5">
          <span>Бизнес-центр</span>
          <Link
            href="/register/office"
            aria-disabled={sending}
            className={cn("-my-3 rounded-lg py-3 text-ui-auth-link active:opacity-60", sending && "pointer-events-none")}
          >
            Изменить БЦ
          </Link>
        </div>
        <OfficeCard office={office} className="mt-2" />
        <SelectField
          label="Роль"
          look="filled"
          chosen={ROLE_OPTIONS.find(({ id }) => id === profile.role) ?? null}
          options={ROLE_OPTIONS}
          onChoose={({ id: role }) => change({ role, group: null })}
          disabled={sending}
          className="mt-3.5"
        />
        {groups.failed ? (
          <SelectFieldFailed label={GROUP[profile.role].label} onRetry={groups.reload} disabled={sending} className="mt-4" />
        ) : (
          <SelectField
            label={GROUP[profile.role].label}
            chosen={group}
            options={groups.options}
            onChoose={(chosen) => change({ group: chosen })}
            hint={groups.loading ? "Загружаем список…" : nothingToChoose ? NOTHING_TO_CHOOSE : GROUP[profile.role].hint}
            disabled={sending || groups.loading || nothingToChoose}
            className="mt-4"
          />
        )}
        {group?.id === OTHER_COMPANY.id ? (
          <AuthField
            label="Название компании"
            placeholder="Введите название вашей компании"
            value={profile.companyName}
            onChange={(event) => change({ companyName: event.target.value })}
            disabled={sending}
            name="organization"
            autoComplete="organization"
            maxLength={255}
            className="mt-4"
          />
        ) : null}
        <AuthField
          {...passwordInput}
          label="Пароль"
          placeholder="Не короче 6 символов"
          value={profile.password}
          onChange={(event) => change({ password: event.target.value })}
          action={
            <button
              type="button"
              onClick={() => setShown(!shown)}
              aria-label={shown ? "Скрыть пароль" : "Показать пароль"}
              className="h-full px-3.5 text-sm font-medium leading-[18px] text-ui-auth-link"
            >
              {shown ? "Скрыть" : "Показать"}
            </button>
          }
        />
        <AuthField
          {...passwordInput}
          label="Повторите пароль"
          placeholder="Тот же пароль"
          value={profile.repeatedPassword}
          onChange={(event) => change({ repeatedPassword: event.target.value })}
        />
        {problem ? (
          <AuthProblem id={problemId} className="mt-[11px]">
            {problem.text}
          </AuthProblem>
        ) : null}
        <AuthButton
          type="submit"
          disabled={!ready && next !== "office" && next !== "phone"}
          busy={sending}
          aria-describedby={problem ? problemId : undefined}
          className={problem ? "mt-2.5" : "mt-6"}
        >
          {sending ? "Отправка…" : NEXT_ACTION[next]}
        </AuthButton>
      </form>
    </AuthScreen>
  );
}
