"use client";

import { useId, useState, type ReactNode } from "react";
import { Archive, Building2 } from "lucide-react";
import { AdminWorkerManagementMobileLayout } from "@/components/admin-worker/management/admin-worker-management-mobile-layout";
import { ConfirmWindow } from "@/components/organizations/confirm-window";
import { OrganizationPage, OrganizationPanel, PageState } from "@/components/organizations/organization-page";
import { Notice } from "@/components/organizations/organization-window";
import { Button } from "@/components/ui/button";
import { ChipTabs } from "@/components/ui/chip-tabs";
import { useLoaded } from "@/hooks/use-loaded";
import { useIsDesktop } from "@/hooks/use-media-query";
import type { RequestFailure } from "@/lib/api-errors";
import type { ApiResponse } from "@/lib/api-transport";
import { officesApi } from "@/lib/offices-api";
import { asSentence, officeTitle, placeTaken, restoreConsequences } from "@/lib/offices/texts";
import type { ManagedOffice, OfficeBoard } from "@/lib/offices/types";
import type { OfficeUsage } from "@/lib/organizations/types";
import { reveal } from "@/lib/reveal";
import { ArchiveOfficeWindow } from "./archive-office-window";
import { ActiveOfficeCard, ArchivedOfficeCard } from "./office-cards";
import { ChangeOfficeWindow, CreateOfficeWindow } from "./office-form-window";
import { OfficeUsageCounter } from "./office-usage";

const TITLE = "Управление офисом";
const TABS = [
  { value: "active", label: "Активные БЦ" },
  { value: "archived", label: "Архив" },
] as const;
type OfficesTab = (typeof TABS)[number]["value"];

/** Открытое окно и то, о чём оно спрашивает: список и счётчик под окном могут обновиться. */
type OfficeAction =
  | { kind: "create" }
  | { kind: "change"; office: ManagedOffice }
  | { kind: "archive" | "restore"; office: ManagedOffice; usage: OfficeUsage };

/** «Управление офисом» — страница Администратора. */
export function OfficesScreen() {
  const isDesktop = useIsDesktop();
  const { data: board, failure, reload } = useLoaded(officesApi.board);
  // На узком экране заголовок уже есть в шапке страницы.
  const content = <OfficeManagement board={board} failed={failure !== null} refresh={reload} heading={isDesktop} />;

  if (isDesktop) return <OrganizationPage>{content}</OrganizationPage>;
  return (
    <AdminWorkerManagementMobileLayout title={TITLE} onRefresh={reload}>
      <div className="flex flex-col gap-5 text-ui-fg">{content}</div>
    </AdminWorkerManagementMobileLayout>
  );
}

/** То же самое разделом чужой страницы: «Управление» Руководителя. `onChanged` обновляет её собственный список офисов. */
export function OfficesSection({ onChanged }: { onChanged: () => Promise<unknown> }) {
  const { data: board, failure, reload } = useLoaded(officesApi.board);
  const refresh = async () => {
    await Promise.all([reload(), onChanged()]);
  };

  return (
    <div className="flex flex-col gap-5 text-ui-fg">
      <OfficeManagement board={board} failed={failure !== null} refresh={refresh} heading />
    </div>
  );
}

interface OfficeManagementProps {
  board: OfficeBoard | null;
  /** Последняя загрузка не удалась. */
  failed: boolean;
  refresh: () => Promise<void>;
  heading: boolean;
}

/** Действующие БЦ, архив и лимит организации. */
function OfficeManagement({ board, failed, refresh, heading }: OfficeManagementProps) {
  if (board) return <Offices board={board} outdated={failed} refresh={refresh} heading={heading} />;
  return (
    <>
      <OfficesHeader heading={heading} />
      {failed ? (
        <PageState failed title="Не удалось загрузить офисы" action={{ label: "Повторить", onClick: refresh }} />
      ) : (
        <PageState title="Загружаем офисы…" />
      )}
    </>
  );
}

function OfficesHeader({ heading, children }: { heading: boolean; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 md:min-h-[59px]">
      <div className="flex flex-col gap-[5px]">
        {heading ? <h1 className="text-[26px] font-semibold leading-[35px]">{TITLE}</h1> : null}
        <p className="text-sm leading-[19px] text-ui-org-muted">Офисы, рабочие часы и переговорные</p>
      </div>
      {children}
    </header>
  );
}

interface OfficesProps {
  board: OfficeBoard;
  /** Последнее обновление не удалось: на экране прежние данные. */
  outdated: boolean;
  refresh: () => Promise<void>;
  heading: boolean;
}

function Offices({ board: { active, archived, usage, refusal }, outdated, refresh, heading }: OfficesProps) {
  const [tab, setTab] = useState<OfficesTab>("active");
  const [action, setAction] = useState<OfficeAction | null>(null);
  /** Итог последнего действия на открытой вкладке. */
  const [outcome, setOutcome] = useState<"added" | { failed: string } | null>(null);
  const panel = useId();

  const start = (next: OfficeAction) => {
    setOutcome(null);
    setAction(next);
  };
  const close = () => setAction(null);
  const openTab = (next: OfficesTab) => {
    setOutcome(null);
    setTab(next);
  };

  /** Окно закрывается уже над новым списком и счётчиком: их отдаёт сервис, экран ничего не пересчитывает сам. */
  const thenRefresh = async (result: ApiResponse<ManagedOffice>) => {
    if (result.ok) await refresh();
    return result;
  };
  const showAdded = () => {
    close();
    setOutcome("added");
  };
  const explainRestoreRefusal = (office: ManagedOffice, { code, error }: RequestFailure) => {
    if (code === "OFFICE_LIMIT_REACHED") {
      close();
      setOutcome({ failed: placeTaken(office.name, error) });
    }
    void refresh();
  };

  const isArchive = tab === "archived";
  const failedText = typeof outcome === "object" ? outcome?.failed : undefined;
  // В архиве причина нужна, только если есть что восстанавливать и её ещё не назвал отказ.
  const reason = refusal && !(isArchive && (!archived.length || failedText)) ? asSentence(refusal.message) : "";

  return (
    <>
      <OfficesHeader heading={heading}>
        {isArchive ? null : (
          <Button
            variant="org-accent"
            size="org"
            disabled={refusal !== null}
            onClick={() => start({ kind: "create" })}
            className="h-[41px] gap-[7px] px-[23px] disabled:bg-ui-org-line disabled:text-ui-org-quiet disabled:opacity-100 [&_svg]:size-[18px]"
          >
            <Building2 strokeWidth={2} aria-hidden />
            Добавить офис
          </Button>
        )}
      </OfficesHeader>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <ChipTabs variant="org" ariaLabel="Списки БЦ" tabs={TABS} value={tab} onChange={openTab} controls={panel} />
        <OfficeUsageCounter usage={usage} />
      </div>

      {outdated ? (
        <Notice tone="failed">
          Не удалось обновить список, на экране прежние данные.{" "}
          <button type="button" onClick={refresh} className="font-semibold underline underline-offset-2">
            Повторить
          </button>
        </Notice>
      ) : null}
      {reason ? <Notice tone="warning">{reason}</Notice> : null}
      {outcome === "added" ? (
        <Notice ref={reveal} tone="added">
          Категории Администрация, Клининг и Техника уже добавлены. Теперь можно настроить локации, кабинеты и переговорные.
        </Notice>
      ) : null}

      <div id={panel} role="tabpanel" aria-label={isArchive ? "Архив" : "Активные БЦ"} className="flex flex-col gap-3">
        {isArchive ? (
          archived.length ? (
            archived.map((office) => (
              <ArchivedOfficeCard
                key={office.id}
                office={office}
                onRestore={refusal ? undefined : () => start({ kind: "restore", office, usage })}
              />
            ))
          ) : (
            <EmptyArchive />
          )
        ) : active.length ? (
          active.map((office) => (
            <ActiveOfficeCard
              key={office.id}
              office={office}
              onChange={() => start({ kind: "change", office })}
              onArchive={() => start({ kind: "archive", office, usage })}
            />
          ))
        ) : (
          <NoOffices />
        )}
      </div>
      {failedText ? (
        <Notice ref={reveal} tone="failed">
          {failedText}
        </Notice>
      ) : null}

      {action?.kind === "create" ? (
        <CreateOfficeWindow thenRefresh={thenRefresh} onClose={close} onCreated={showAdded} onRefused={refresh} />
      ) : null}
      {action?.kind === "change" ? (
        <ChangeOfficeWindow office={action.office} thenRefresh={thenRefresh} onClose={close} onRefused={refresh} />
      ) : null}
      {action?.kind === "archive" ? (
        <ArchiveOfficeWindow office={action.office} usage={action.usage} refresh={refresh} onClose={close} />
      ) : null}
      {action?.kind === "restore" ? (
        <ConfirmWindow
          title={`Восстановить ${officeTitle(action.office.name)}?`}
          text={restoreConsequences(action.usage)}
          label="Восстановить"
          savingLabel="Восстановление…"
          failed="Не удалось восстановить БЦ. Он остался в архиве. Повторите попытку."
          send={async () => thenRefresh(await officesApi.restore(action.office.id))}
          onDone={close}
          onRefused={(failure) => explainRestoreRefusal(action.office, failure)}
          onClose={close}
        />
      ) : null}
    </>
  );
}

function NoOffices() {
  return (
    <OrganizationPanel className="flex flex-col items-center gap-3 px-4 py-11 text-center">
      <p className="text-xl font-semibold leading-[27px]">БЦ ещё не добавлены</p>
      <p className="text-sm leading-[19px] text-ui-org-muted">Добавьте первый офис, чтобы настроить рабочие пространства.</p>
    </OrganizationPanel>
  );
}

function EmptyArchive() {
  return (
    <section className="flex flex-col items-center gap-2.5 rounded-xl bg-ui-org-card px-4 py-[38px] text-center">
      <Archive className="size-8 text-ui-org-muted" strokeWidth={1.6} aria-hidden />
      <p className="text-lg font-semibold leading-[21px]">Архив пуст</p>
      <p className="text-sm leading-[17px] text-ui-org-quiet">Здесь появятся бизнес-центры, которые вы перенесёте в архив.</p>
    </section>
  );
}
