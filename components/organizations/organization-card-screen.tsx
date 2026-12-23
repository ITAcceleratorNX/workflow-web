"use client";

import { useCallback, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useLoaded } from "@/hooks/use-loaded";
import type { ApiResponse } from "@/lib/api-transport";
import { organizationsApi } from "@/lib/organizations-api";
import { usageLabel } from "@/lib/organizations/registry";
import type { OrganizationCard, OrganizationOffice } from "@/lib/organizations/types";
import { cn } from "@/lib/utils";
import { OrganizationPage, OrganizationPanel, PageState } from "./organization-page";
import { OrganizationStatusBadge } from "./organization-status";

/** Адрес без номера организации: ответ тот же, что и на незнакомый номер. */
const NOT_FOUND: ApiResponse<OrganizationCard> = { ok: false, status: 404, error: "Организация не найдена" };

/** Карточка организации: статус, Администратор и БЦ. */
export function OrganizationCardScreen({ id }: { id: number | null }) {
  const { data: organization, failure, reload } = useLoaded(
    useCallback(async (signal: AbortSignal) => (id === null ? NOT_FOUND : organizationsApi.card(id, signal)), [id]),
  );

  return (
    <OrganizationPage>
      <Link
        href="/manager/organizations"
        className="flex h-10 items-center gap-2 self-start rounded-[10px] px-4 text-sm font-semibold text-ui-org-accent transition-colors hover:bg-ui-org-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-org-accent"
      >
        <ChevronLeft className="size-4" strokeWidth={2.5} aria-hidden />
        Все организации
      </Link>
      {organization ? (
        <OrganizationDetails organization={organization} />
      ) : failure?.status === 404 ? (
        <PageState failed title="Организация не найдена" />
      ) : failure ? (
        <PageState failed title="Не удалось загрузить организацию" action={{ label: "Повторить", onClick: reload }} />
      ) : (
        <PageState title="Загружаем организацию…" />
      )}
    </OrganizationPage>
  );
}

function OrganizationDetails({ organization }: { organization: OrganizationCard }) {
  return (
    <>
      <header className="flex min-h-10 items-center gap-3">
        <h1 className="min-w-0 break-words text-[26px] font-semibold leading-[35px]">{organization.name}</h1>
        <OrganizationStatusBadge status={organization.status} />
      </header>
      <Administrators organization={organization} />
      <Offices organization={organization} />
    </>
  );
}

/** Администратор сторонней организации один. У TMK их несколько, поэтому общей замены нет, а список — без выделения. */
function Administrators({ organization: { admins, usage } }: { organization: OrganizationCard }) {
  const platform = usage.unlimited;
  return (
    <OrganizationPanel className="flex flex-col gap-3 p-[18px]">
      <h2 className={cn("font-semibold", platform ? "text-lg leading-[21px]" : "flex min-h-10 items-center text-[17px] leading-[23px]")}>
        {platform ? "Администраторы" : "Администратор"}
      </h2>
      {admins.length ? (
        <ul className={cn("flex flex-col gap-3", platform && "text-base leading-[23px] text-ui-org-soft")}>
          {admins.map(({ id, full_name, phone }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-3">
              <span className={cn("min-w-0 break-words md:w-[260px]", !platform && "text-[15px] font-semibold leading-5")}>{full_name}</span>
              <span className={cn(!platform && "text-sm leading-[19px] text-ui-org-muted")}>{phone}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote>Администратор не назначен</EmptyNote>
      )}
    </OrganizationPanel>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-base leading-[23px] text-ui-org-soft">{children}</p>;
}

function Offices({ organization: { offices, usage } }: { organization: OrganizationCard }) {
  return (
    <OrganizationPanel className="flex flex-col gap-[11px] p-[18px]">
      <div className={cn("flex items-center gap-3", !usage.unlimited && "min-h-10")}>
        <h2 className="text-lg font-semibold leading-6">Бизнес-центры</h2>
        <span className="text-[15px] font-semibold leading-5 text-ui-org-accent">{usageLabel(usage)}</span>
      </div>
      {offices.length ? (
        <ul className="flex flex-col gap-[11px]">
          {offices.map((office) => (
            <OfficeRow key={office.id} office={office} />
          ))}
        </ul>
      ) : (
        <EmptyNote>БЦ ещё не добавлены</EmptyNote>
      )}
    </OrganizationPanel>
  );
}

function OfficeRow({ office: { name, city, address, archived_at } }: { office: OrganizationOffice }) {
  return (
    <li className="flex min-h-[38px] flex-wrap items-center gap-x-3 text-sm leading-[19px] md:flex-nowrap">
      <span className="min-w-0 break-words font-semibold md:w-[260px] md:shrink-0">{name}</span>
      <span className="min-w-0 flex-1 break-words text-ui-org-muted">{[city, address].filter(Boolean).join(", ")}</span>
      <span
        className={cn(
          "w-[94px] shrink-0 text-[13px] font-medium leading-[17px]",
          archived_at ? "text-ui-org-muted" : "text-ui-org-success",
        )}
      >
        {archived_at ? "В архиве" : "Активный"}
      </span>
    </li>
  );
}
