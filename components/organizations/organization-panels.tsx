import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { officeAddress } from "@/lib/offices/texts";
import { usageLabel } from "@/lib/organizations/registry";
import type { OrganizationCard, OrganizationOffice, OrganizationStatus } from "@/lib/organizations/types";
import { cn } from "@/lib/utils";
import { OrganizationPanel } from "./organization-page";

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-base leading-[23px] text-ui-org-soft">{children}</p>;
}

interface AdministratorsPanelProps {
  organization: OrganizationCard;
  /** Нет — действие недоступно, и кнопки нет. */
  onReplace?: () => void;
  onIssuePassword?: () => void;
}

/** Администратор сторонней организации один. У TMK их несколько, поэтому общей замены нет, а список — без выделения. */
export function AdministratorsPanel({ organization: { admins, usage }, onReplace, onIssuePassword }: AdministratorsPanelProps) {
  const platform = usage.unlimited;
  return (
    <OrganizationPanel className="flex flex-col gap-3 p-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className={cn("flex-1 font-semibold", platform ? "text-lg leading-[21px]" : "text-[17px] leading-[23px]")}>
          {platform ? "Администраторы" : "Администратор"}
        </h2>
        {onIssuePassword ? (
          <Button variant="org-neutral" size="org" onClick={onIssuePassword}>
            Выдать новый пароль
          </Button>
        ) : null}
        {onReplace ? (
          <Button variant="org-neutral" size="org" onClick={onReplace}>
            Заменить Администратора
          </Button>
        ) : null}
      </div>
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

/** БЦ организации и занятые места. `onChange` — «Редактировать» название и лимит. */
export function OfficesPanel({ organization: { offices, usage }, onChange }: { organization: OrganizationCard; onChange?: () => void }) {
  return (
    <OrganizationPanel className="flex flex-col gap-[11px] p-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold leading-6">Бизнес-центры</h2>
        <span className="text-[15px] font-semibold leading-5 text-ui-org-accent">{usageLabel(usage)}</span>
        {onChange ? (
          <Button variant="org-neutral" size="org" onClick={onChange} className="ml-auto">
            Редактировать
          </Button>
        ) : null}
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

function OfficeRow({ office }: { office: OrganizationOffice }) {
  const { name, archived_at } = office;
  return (
    <li className="flex min-h-[38px] flex-wrap items-center gap-x-3 text-sm leading-[19px] md:flex-nowrap">
      <span className="min-w-0 break-words font-semibold md:w-[260px] md:shrink-0">{name}</span>
      <span className="min-w-0 flex-1 break-words text-ui-org-muted">{officeAddress(office)}</span>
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

interface AccessPanelProps {
  status: OrganizationStatus;
  onBlock: () => void;
  onRestore: () => void;
}

/** «Управление доступом к организации»: блокировка и её снятие. */
export function AccessPanel({ status, onBlock, onRestore }: AccessPanelProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="flex-1 text-sm leading-[19px] text-ui-org-muted">Управление доступом к организации</p>
      {status === "active" ? (
        <Button variant="org-danger" size="org" onClick={onBlock}>
          Заблокировать
        </Button>
      ) : (
        <Button variant="org-accent" size="org-window" onClick={onRestore}>
          Восстановить доступ
        </Button>
      )}
    </div>
  );
}
