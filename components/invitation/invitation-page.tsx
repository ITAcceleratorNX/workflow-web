"use client";

import { useCallback, type ReactNode } from "react";
import Image from "next/image";

import { useLoaded } from "@/hooks/use-loaded";
import { useMobilePlatform } from "@/hooks/use-mobile-platform";
import { apiTransport } from "@/lib/api-transport";
import { storeUrl } from "@/lib/app-download";
import { getThumbnailUrl } from "@/lib/imageOptimization";
import { createInvitationApi, mobileAppInvitationUrl, type InvitedOffice } from "@/lib/invitation";
import { cn } from "@/lib/utils";

const invitationApi = createInvitationApi(apiTransport);

const ACTION =
  "flex min-h-[50px] w-full items-center justify-center rounded-[14px] px-4 text-center text-[15px] font-semibold leading-5 text-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff804a] focus-visible:ring-offset-2 focus-visible:ring-offset-black active:opacity-80";

/** Приглашение в БЦ для тех, у кого Workflow ещё не установлен. */
export function InvitationPage({ code }: { code: string }) {
  const load = useCallback((signal: AbortSignal) => invitationApi.office(code, signal), [code]);
  const { data, failure, loading, reload } = useLoaded(load);
  const platform = useMobilePlatform();
  const onPhone = platform !== "other";
  const unavailable = failure?.status === 404;

  return (
    <main className="min-h-dvh bg-black px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(52px,env(safe-area-inset-top))] text-white">
      <div className="mx-auto w-full max-w-[420px]">
        <p className="text-[26px] font-bold leading-[35px]">WorkFlow</p>
        <h1 className="mt-4 text-[23px] font-semibold leading-[31px]">
          {unavailable ? "Регистрация по этому приглашению недоступна" : "Приглашение в БЦ"}
        </h1>

        {data ? <OfficeCard office={data.office} /> : null}
        {loading && !data ? <OfficeCardSkeleton /> : null}
        {unavailable ? (
          <Note>Выберите доступный бизнес-центр в приложении или войдите в существующий аккаунт.</Note>
        ) : failure ? (
          <Note>
            Не удалось загрузить данные БЦ.{" "}
            <button type="button" onClick={reload} className="font-semibold text-[#ff804a]">
              Повторить
            </button>
          </Note>
        ) : null}

        <div className="mt-[26px] space-y-2.5">
          <a href={storeUrl(platform) || "/download"} className={cn(ACTION, "bg-[#e25b26]")}>
            Установить Workflow
          </a>
          {/* На компьютере открывать нечего: приложение есть только на телефонах и планшетах. */}
          {onPhone ? (
            <a href={mobileAppInvitationUrl(code)} className={cn(ACTION, "bg-[#242426]")}>
              Открыть приложение
            </a>
          ) : null}
        </div>
        {unavailable ? null : (
          <Note>
            {onPhone
              ? "После установки вернитесь сюда и нажмите «Открыть приложение»: бизнес-центр уже будет выбран."
              : "Чтобы зарегистрироваться, откройте эту ссылку на телефоне."}
          </Note>
        )}
      </div>
    </main>
  );
}

function OfficeCard({ office }: { office: InvitedOffice }) {
  return (
    <div className="mt-4 flex min-h-[88px] items-center gap-3 rounded-[15px] bg-[#242426] p-3">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-[10px] bg-[#373739]">
        {office.photo ? <Image src={getThumbnailUrl(office.photo)} alt="" fill sizes="64px" className="object-cover" /> : null}
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-base font-semibold leading-[21px]">{office.name}</p>
        <p className="text-sm leading-[19px] text-[#c2c2c7]">
          {office.city}, {office.address}
        </p>
      </div>
    </div>
  );
}

function OfficeCardSkeleton() {
  return (
    <div role="status" aria-label="Загружаем бизнес-центр" className="mt-4 flex min-h-[88px] items-center gap-3 rounded-[15px] bg-[#1c1c1e] p-3">
      <div className="size-16 shrink-0 rounded-[10px] bg-[#242426]" />
      <div className="space-y-[15px]">
        <div className="h-[13px] w-[116px] rounded-[5px] bg-[#242426]" />
        <div className="h-2.5 w-40 rounded-[5px] bg-[#242426]" />
      </div>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-sm leading-[21px] text-[#acacb2]">{children}</p>;
}
