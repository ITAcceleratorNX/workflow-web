"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheckBig, CircleDot, Inbox, Users } from "lucide-react";
import { KpiCard } from "@/components/manager/statistics/desktop/stats-ui";
import { useLoaded } from "@/hooks/use-loaded";
import { organizationsApi } from "@/lib/organizations-api";
import { filterOrganizations, NO_FILTER, registryTotals } from "@/lib/organizations/registry";
import type { CreatedOrganization } from "@/lib/organizations/types";
import { CreateOrganizationWindow } from "./create-organization-window";
import { OrganizationPage, OrganizationPanel, PageState } from "./organization-page";
import { OrganizationsTable } from "./organizations-table";
import { OrganizationsToolbar } from "./organizations-toolbar";
import { AccessOwner, TemporaryPasswordWindow } from "./temporary-password-window";

/** «Организации»: вся платформа, какую бы организацию Руководитель ни выбрал для работы. */
export function OrganizationsScreen() {
  const router = useRouter();
  const { data: organizations, failure, reload } = useLoaded(organizationsApi.list);
  const [filter, setFilter] = useState(NO_FILTER);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<CreatedOrganization | null>(null);

  const totals = useMemo(() => organizations && registryTotals(organizations), [organizations]);
  const found = useMemo(() => organizations && filterOrganizations(organizations, filter), [organizations, filter]);

  const showAccess = useCallback(
    (organization: CreatedOrganization) => {
      setCreating(false);
      setCreated(organization);
      reload();
    },
    [reload],
  );

  const openCreated = () => {
    if (!created) return;
    setCreated(null);
    router.push(`/manager/organizations/${created.id}`);
  };

  return (
    <OrganizationPage>
      <header className="flex flex-col gap-[5px]">
        <h1 className="text-[26px] font-semibold leading-[35px]">Организации</h1>
        <p className="text-sm leading-[19px] text-ui-org-muted">Все заказчики Workflow независимо от выбора в шапке</p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard tone="neutral" icon={Inbox} label="Всего организаций" value={totals?.all ?? "—"} />
        <KpiCard tone="green" icon={CircleCheckBig} label="Активные организации" value={totals?.active ?? "—"} />
        <KpiCard tone="blue" icon={CircleDot} label="Подключённые БЦ" value={totals?.offices ?? "—"} />
        <KpiCard tone="teal" icon={Users} label="Пользователи" value={totals?.users ?? "—"} />
      </div>

      <OrganizationPanel className="overflow-hidden">
        <OrganizationsToolbar filter={filter} onFilter={setFilter} onCreate={() => setCreating(true)} />
        {failure ? (
          <PageState failed title="Не удалось загрузить организации" action={{ label: "Повторить", onClick: reload }} />
        ) : !organizations || !found ? (
          <PageState title="Загружаем организации…" />
        ) : found.length === 0 ? (
          <PageState
            title="Организации не найдены"
            action={{ label: "Сбросить фильтры", onClick: () => setFilter(NO_FILTER) }}
          />
        ) : (
          <OrganizationsTable organizations={found}>
            {organizations.length === 1 ? <PageState title="Других организаций пока нет" /> : null}
          </OrganizationsTable>
        )}
      </OrganizationPanel>

      {creating ? (
        <CreateOrganizationWindow onClose={() => setCreating(false)} onCreated={showAccess} onRefused={reload} />
      ) : null}
      {created ? (
        <TemporaryPasswordWindow
          title="Организация создана"
          phone={created.admins[0]?.phone}
          password={created.temporary_password}
          onClose={openCreated}
        >
          <AccessOwner>{created.name}</AccessOwner>
        </TemporaryPasswordWindow>
      ) : null}
    </OrganizationPage>
  );
}
