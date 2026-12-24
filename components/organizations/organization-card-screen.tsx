"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useLoaded } from "@/hooks/use-loaded";
import type { ApiResponse } from "@/lib/api-transport";
import { organizationsApi } from "@/lib/organizations-api";
import type { OrganizationCard } from "@/lib/organizations/types";
import { OrganizationDetails } from "./organization-details";
import { OrganizationPage, PageState } from "./organization-page";

/** Адрес без номера организации: ответ тот же, что и на незнакомый номер. */
const NOT_FOUND: ApiResponse<OrganizationCard> = { ok: false, status: 404, error: "Организация не найдена" };

/** Карточка организации: статус, Администратор, БЦ и действия с ними. */
export function OrganizationCardScreen({ id }: { id: number | null }) {
  const { data: organization, failure, reload, replace } = useLoaded(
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
        <OrganizationDetails organization={organization} onChanged={replace} onStale={reload} />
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
