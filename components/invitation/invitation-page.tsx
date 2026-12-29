"use client";

import { useCallback, type ReactNode } from "react";
import { redirect, useRouter } from "next/navigation";
import { Check, X } from "lucide-react";

import { AuthButton, AuthLink } from "@/components/auth/auth-button";
import { AuthPrompt } from "@/components/auth/auth-prompt";
import { AuthResultScreen } from "@/components/auth/auth-result";
import { OfficeCard, OfficeCardSkeleton } from "@/components/registration/office-card";
import { useLoaded } from "@/hooks/use-loaded";
import { useMobilePlatform } from "@/hooks/use-mobile-platform";
import { storeUrl } from "@/lib/app-download";
import { clientRegistrationApi } from "@/lib/client-registration-api";
import { hasOpenRequest } from "@/lib/client-registration/progress";
import { mobileAppInvitationUrl } from "@/lib/invitation";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRegistrationStore } from "@/stores/registration-store";

/** Приглашение в БЦ для тех, у кого Workflow не установлен: поставить приложение или зарегистрироваться на сайте. */
export function InvitationPage({ code }: { code: string }) {
  const signedIn = useAuthStore((state) => state.token !== null && !state.isGuest);
  const waiting = useRegistrationStore(hasOpenRequest);
  if (signedIn) return <AlreadySignedIn />;
  if (waiting) redirect("/register/status");
  return <Invitation code={code} />;
}

function Invitation({ code }: { code: string }) {
  const router = useRouter();
  const load = useCallback((signal: AbortSignal) => clientRegistrationApi.invitation(code, signal), [code]);
  const { data, failure, loading, reload } = useLoaded(load);
  const platform = useMobilePlatform();
  const onPhone = platform !== "other";

  if (failure?.status === 404) return <Unavailable />;

  /** БЦ не загрузился — регистрация всё равно начнётся, а выберут его из списка. */
  const register = () => {
    useRegistrationStore.getState().openInvitation(code, data?.office ?? null);
    router.push("/register");
  };
  const registerHere = (
    <AuthButton tone={onPhone ? "link" : "accent"} onClick={register} disabled={loading && !data}>
      Зарегистрироваться на сайте
    </AuthButton>
  );

  return (
    <main className="auth-theme min-h-dvh bg-ui-auth-canvas px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(52px,env(safe-area-inset-top))] text-ui-auth-fg">
      <div className="mx-auto w-full max-w-[420px]">
        <p className="text-[26px] font-bold leading-[35px]">WorkFlow</p>
        <h1 className="mt-4 text-[23px] font-semibold leading-[31px]">Приглашение в БЦ</h1>

        {data ? <OfficeCard office={data.office} className="mt-4" /> : null}
        {loading && !data ? (
          <div role="status" aria-label="Загружаем бизнес-центр" className="mt-4">
            <OfficeCardSkeleton />
          </div>
        ) : null}
        {failure ? (
          <Note>
            Не удалось загрузить данные БЦ.{" "}
            <button type="button" onClick={reload} className="font-semibold text-ui-auth-link">
              Повторить
            </button>
          </Note>
        ) : null}

        <div className="mt-[26px] space-y-2.5">
          {onPhone ? null : registerHere}
          <AuthLink href={storeUrl(platform) || "/download"} tone={onPhone ? "accent" : "plain"}>
            Установить Workflow
          </AuthLink>
          {/* На компьютере открывать нечего: приложение есть только на телефонах и планшетах. */}
          {onPhone ? (
            <AuthLink href={mobileAppInvitationUrl(code)} tone="plain">
              Открыть приложение
            </AuthLink>
          ) : null}
          {onPhone ? registerHere : null}
        </div>
        {onPhone ? (
          <Note>После установки вернитесь сюда и нажмите «Открыть приложение»: бизнес-центр уже будет выбран.</Note>
        ) : null}
        <AuthPrompt question="Уже есть аккаунт?" action="Войти" href="/login" className="mt-2.5" />
      </div>
    </main>
  );
}

function Unavailable() {
  return (
    <AuthResultScreen
      icon={X}
      tone="danger"
      title="Регистрация по этому приглашению недоступна"
      text="Выберите доступный бизнес-центр вручную или войдите в существующий аккаунт."
    >
      <AuthLink href="/register" onClick={useRegistrationStore.getState().start} className="mt-[25px]">
        Найти БЦ вручную
      </AuthLink>
      <AuthLink href="/login" tone="link" className="mt-2.5">
        Войти
      </AuthLink>
    </AuthResultScreen>
  );
}

/** Приглашение ничего не меняет у того, кто уже вошёл: ни организацию, ни права. */
function AlreadySignedIn() {
  return (
    <AuthResultScreen
      icon={Check}
      title="Вы уже вошли"
      text="Приглашение не изменит вашу организацию и права доступа. Новый запрос не отправлен."
    >
      <AuthLink href="/" className="mt-[25px]">
        Вернуться в Workflow
      </AuthLink>
    </AuthResultScreen>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-sm leading-[21px] text-ui-auth-muted">{children}</p>;
}
