"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { RegistryFilter } from "@/lib/organizations/registry";
import { cn } from "@/lib/utils";
import { DESKTOP_INPUT_TEXT } from "./organization-window";

const STATUSES: { value: RegistryFilter["status"]; label: string }[] = [
  { value: null, label: "Все статусы" },
  { value: "active", label: "Активные" },
  { value: "blocked", label: "Заблокированные" },
];

interface OrganizationsToolbarProps {
  filter: RegistryFilter;
  onFilter: (filter: RegistryFilter) => void;
  onCreate: () => void;
}

/** Поиск, статус и «Создать организацию» над списком. */
export function OrganizationsToolbar({ filter, onFilter, onCreate }: OrganizationsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-[18px]">
      <label className="flex h-[42px] min-w-[220px] flex-1 items-center gap-2.5 rounded-[10px] border border-ui-fg/[0.08] bg-ui-org-page px-3 focus-within:border-ui-org-accent">
        <Search className="size-[18px] shrink-0 text-ui-org-muted" aria-hidden />
        <input
          type="search"
          value={filter.query}
          onChange={(event) => onFilter({ ...filter, query: event.target.value })}
          placeholder="Поиск по названию"
          aria-label="Поиск по названию"
          autoComplete="off"
          className={cn(
            DESKTOP_INPUT_TEXT,
            "h-full min-w-0 flex-1 bg-transparent text-ui-fg outline-none placeholder:text-ui-org-muted [&::-webkit-search-cancel-button]:appearance-none",
          )}
        />
      </label>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="org-neutral" size="org">
            {STATUSES.find(({ value }) => value === filter.status)?.label}
            <ChevronDown strokeWidth={2.5} aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-[200px] rounded-xl border-ui-fg/15 bg-ui-popover p-1.5 text-ui-fg shadow-2xl"
        >
          {STATUSES.map(({ value, label }) => {
            const chosen = value === filter.status;
            return (
              <DropdownMenuItem
                key={label}
                onSelect={() => onFilter({ ...filter, status: value })}
                className={cn(
                  "h-10 cursor-pointer justify-between rounded-[10px] px-3 text-sm focus:bg-ui-fg/[0.08] focus:text-ui-fg",
                  chosen && "font-semibold text-ui-org-link focus:text-ui-org-link",
                )}
              >
                {label}
                {chosen ? <Check aria-label="Выбрано" /> : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="org-accent" size="org" onClick={onCreate}>
        <span aria-hidden>＋</span>
        Создать организацию
      </Button>
    </div>
  );
}
