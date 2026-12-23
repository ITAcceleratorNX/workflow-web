"use client";

import { useId, useState, type ReactNode } from "react";
import { Archive, Building2, ChevronDown, Clock, Pencil } from "lucide-react";
import { OrganizationPanel } from "@/components/organizations/organization-page";
import { Button } from "@/components/ui/button";
import { officeAddress } from "@/lib/offices/texts";
import type { ManagedOffice } from "@/lib/offices/types";
import { officeHours } from "@/lib/offices/working-hours";
import { cn } from "@/lib/utils";

function OfficeSummary({ office }: { office: ManagedOffice }) {
  return (
    <>
      <Building2 className="size-5 shrink-0 text-ui-org-accent" strokeWidth={2} aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px] text-left">
        <span className="break-words text-base font-semibold leading-[21px]">{office.name}</span>
        <span className="break-words text-sm leading-[19px] text-ui-org-muted">{officeAddress(office)}</span>
      </span>
    </>
  );
}

/** Кнопка внутри раскрытой карточки. */
function CardAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="org-control" size="org" onClick={onClick} className="gap-[7px] px-[15px] [&_svg]:size-[17px]">
      {children}
    </Button>
  );
}

interface ActiveOfficeCardProps {
  office: ManagedOffice;
  onChange: () => void;
  onArchive: () => void;
}

/** Действующий БЦ: по нажатию — часы работы и действия. */
export function ActiveOfficeCard({ office, onChange, onArchive }: ActiveOfficeCardProps) {
  const [open, setOpen] = useState(false);
  const details = useId();
  const { start, end } = officeHours(office);
  return (
    <OrganizationPanel>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? details : undefined}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex w-full items-center gap-[15px] rounded-[14px] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-org-accent",
          open && "pb-3",
        )}
      >
        <OfficeSummary office={office} />
        <ChevronDown
          className={cn("size-4 shrink-0 text-ui-org-muted transition-transform motion-reduce:transition-none", open && "rotate-180")}
          strokeWidth={2.5}
          aria-hidden
        />
      </button>
      {open ? (
        <div id={details} className="px-4 pb-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-ui-org-head p-3.5">
            <p className="flex flex-1 items-center gap-[9px] whitespace-nowrap text-sm font-medium leading-[17px] text-ui-org-quiet">
              <Clock className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
              Часы работы
              <span className="text-[15px] font-semibold leading-[18px] text-ui-fg">
                {start}–{end}
              </span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              <CardAction onClick={onChange}>
                <Pencil strokeWidth={1.75} aria-hidden />
                Редактировать
              </CardAction>
              <CardAction onClick={onArchive}>
                <Archive strokeWidth={1.75} aria-hidden />В архив
              </CardAction>
            </div>
          </div>
        </div>
      ) : null}
    </OrganizationPanel>
  );
}

interface ArchivedOfficeCardProps {
  office: ManagedOffice;
  /** Нет — места для него сейчас нет. */
  onRestore?: () => void;
}

/** БЦ в архиве: его можно только вернуть. */
export function ArchivedOfficeCard({ office, onRestore }: ArchivedOfficeCardProps) {
  return (
    <OrganizationPanel className="flex flex-wrap items-center gap-[15px] p-4">
      <OfficeSummary office={office} />
      <Button variant="org-neutral" size="org" disabled={!onRestore} onClick={onRestore} className="disabled:opacity-40">
        Восстановить
      </Button>
    </OrganizationPanel>
  );
}
