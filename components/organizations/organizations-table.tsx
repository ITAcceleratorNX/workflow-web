import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { administratorsLabel, usageLabel } from "@/lib/organizations/registry";
import type { OrganizationSummary } from "@/lib/organizations/types";
import { cn } from "@/lib/utils";
import { OrganizationStatusBadge } from "./organization-status";

/** Колонки макета: сужается только название, поэтому на 1280 px строка та же. */
const COLUMNS = "grid grid-cols-[minmax(0,1fr)_143px_177px_133px_109px_16px] items-center gap-x-2.5 px-4";

/** Строки организаций. Строка целиком — ссылка на карточку. `children` — пояснение под ними. */
export function OrganizationsTable({ organizations, children }: { organizations: OrganizationSummary[]; children?: ReactNode }) {
  return (
    // relative — чтобы невидимые подписи прокручивались вместе со строками, а не расширяли страницу.
    <div className="relative overflow-x-auto">
      <div className="min-w-[820px]">
        <div aria-hidden className={cn(COLUMNS, "h-[42px] bg-ui-org-head text-[13px] leading-[17px] text-ui-org-muted")}>
          <span>Название</span>
          <span>Статус</span>
          <span>Администратор</span>
          <span>БЦ и лимит</span>
          <span>Пользователи</span>
        </div>
        <ul>
          {organizations.map((organization) => (
            <li key={organization.id} className="border-t border-ui-org-line">
              <Link
                href={`/manager/organizations/${organization.id}`}
                className={cn(
                  COLUMNS,
                  "min-h-[66px] py-3 text-sm leading-[19px] transition-colors hover:bg-ui-fg/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ui-org-accent",
                )}
              >
                <span title={organization.name} className="line-clamp-2 break-words font-semibold">
                  {organization.name}
                </span>
                <span>
                  <OrganizationStatusBadge status={organization.status} />
                </span>
                <Cell label="Администратор" title={organization.admins.map(({ full_name }) => full_name).join(", ")}>
                  {administratorsLabel(organization.admins)}
                </Cell>
                <Cell label="БЦ и лимит">{usageLabel(organization.usage)}</Cell>
                <Cell label="Пользователи">{organization.users_count}</Cell>
                <ChevronRight className="size-4 text-ui-org-muted" strokeWidth={2.5} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        {children ? <div className="border-t border-ui-org-line">{children}</div> : null}
      </div>
    </div>
  );
}

/** Подпись колонки слышна диктору в каждой строке: шапка таблицы — только для глаз. */
function Cell({ label, title, children }: { label: string; title?: string; children: ReactNode }) {
  return (
    <span title={title} className="truncate">
      <span className="sr-only">{label}: </span>
      {children}
    </span>
  );
}
