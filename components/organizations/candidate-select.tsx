"use client";

import { useCallback, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLoaded } from "@/hooks/use-loaded";
import { organizationsApi } from "@/lib/organizations-api";
import type { AdministratorCandidate, CandidatesPage } from "@/lib/organizations/types";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";
import { DESKTOP_INPUT_TEXT, FIELD_BOX, FieldFrame } from "./organization-window";

interface CandidateSelectProps {
  organizationId: number;
  value: AdministratorCandidate | null;
  error?: string;
  disabled: boolean;
  onChange: (candidate: AdministratorCandidate) => void;
}

/** «Сотрудник»: список людей этой организации с поиском по ФИО и телефону в самом поле. */
export function CandidateSelect({ organizationId, value, error, disabled, onChange }: CandidateSelectProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);

  const query = text.trim();
  const settledQuery = useDebouncedValue(query);
  const { data, failure, loading, reload } = useLoaded(
    useCallback((signal: AbortSignal) => organizationsApi.candidates(organizationId, settledQuery, signal), [organizationId, settledQuery]),
    { keep: true },
  );
  const searching = loading || query !== settledQuery;
  const found = data?.items ?? [];

  const show = () => {
    if (disabled || open) return;
    setActive(Math.max(0, found.findIndex(({ id }) => id === value?.id)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setText("");
  };
  const choose = (candidate: AdministratorCandidate) => {
    onChange(candidate);
    close();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      if (!open) return show();
      const next = Math.min(found.length - 1, Math.max(0, active + step));
      setActive(next);
      if (found[next]) reveal(document.getElementById(`${listId}-${found[next].id}`));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      // Пока ищем, в списке ответ на прежний запрос: назначить не того человека нельзя.
      if (!searching && found[active]) choose(found[active]);
    } else if (event.key === "Tab") {
      close();
    }
  };

  return (
    <FieldFrame label="Сотрудник" error={error}>
      {(attributes) => (
        <Popover open={open} onOpenChange={(next) => (next ? show() : close())}>
          <PopoverAnchor asChild>
            <div ref={box} className="relative">
              <input
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={open && found[active] ? `${listId}-${found[active].id}` : undefined}
                autoComplete="off"
                maxLength={100}
                disabled={disabled}
                value={open ? text : (value?.full_name ?? "")}
                placeholder={open ? (value?.full_name ?? "ФИО или телефон") : "Выберите сотрудника"}
                onClick={show}
                onChange={(event) => {
                  show();
                  setText(event.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                className={cn(
                  FIELD_BOX,
                  DESKTOP_INPUT_TEXT,
                  "w-full truncate pl-3 pr-9 outline-none placeholder:text-ui-org-muted focus-visible:border-ui-org-accent disabled:opacity-60",
                )}
                {...attributes}
              />
              <ChevronDown
                aria-hidden
                strokeWidth={2.5}
                className={cn("pointer-events-none absolute right-3 top-3.5 size-4", open && "rotate-180")}
              />
            </div>
          </PopoverAnchor>
          <PopoverContent
            align="start"
            sideOffset={6}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (box.current?.contains(event.target as Node)) event.preventDefault();
            }}
            // Окно запрещает прокрутку всего, что вне его, а список лежит рядом с окном, не внутри.
            onWheel={(event) => event.stopPropagation()}
            onTouchMove={(event) => event.stopPropagation()}
            className="max-h-[min(306px,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] overflow-y-auto rounded-xl border-ui-fg/15 bg-ui-raised p-1.5 text-ui-fg shadow-2xl data-[state=closed]:hidden"
          >
            <ul id={listId} role="listbox" aria-label="Сотрудники организации" aria-busy={searching}>
              {found.map((candidate, index) => (
                <CandidateOption
                  key={candidate.id}
                  id={`${listId}-${candidate.id}`}
                  candidate={candidate}
                  chosen={candidate.id === value?.id}
                  active={index === active}
                  onPoint={() => setActive(index)}
                  onChoose={() => choose(candidate)}
                />
              ))}
            </ul>
            <ListNote page={data} failed={failure !== null} searching={searching} query={query} onRetry={reload} />
          </PopoverContent>
        </Popover>
      )}
    </FieldFrame>
  );
}

interface CandidateOptionProps {
  id: string;
  candidate: AdministratorCandidate;
  chosen: boolean;
  /** Под указателем или выбран стрелками. */
  active: boolean;
  onPoint: () => void;
  onChoose: () => void;
}

function CandidateOption({ id, candidate: { full_name, phone }, chosen, active, onPoint, onChoose }: CandidateOptionProps) {
  return (
    <li
      id={id}
      ref={chosen ? reveal : undefined}
      role="option"
      aria-selected={chosen}
      onMouseMove={active ? undefined : onPoint}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onChoose}
      className={cn(
        "flex min-h-[58px] cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2",
        chosen ? "bg-ui-org-warning-soft" : active && "bg-ui-fg/[0.06]",
        chosen && active && "ring-1 ring-inset ring-ui-org-accent/60",
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[15px] font-medium leading-[18px]">{full_name}</span>
        <span className="text-[13px] leading-4 text-ui-org-muted">{phone}</span>
      </span>
      {chosen ? <Check className="size-5 shrink-0 text-ui-org-accent" strokeWidth={2.4} aria-hidden /> : null}
    </li>
  );
}

interface ListNoteProps {
  page: CandidatesPage | null;
  failed: boolean;
  searching: boolean;
  query: string;
  onRetry: () => void;
}

/** Строка под списком: идёт поиск, никого нет, показаны не все. */
function ListNote({ page, failed, searching, query, onRetry }: ListNoteProps) {
  let note: ReactNode = null;
  if (searching) note = page?.items.length ? null : "Ищем сотрудников…";
  else if (failed) {
    note = (
      <>
        Не удалось загрузить сотрудников.{" "}
        <button type="button" onClick={onRetry} className="font-semibold text-ui-org-link hover:underline focus-visible:underline focus-visible:outline-none">
          Повторить
        </button>
      </>
    );
  } else if (page && !page.items.length) {
    note = query ? "Никого не нашли. Проверьте ФИО или телефон." : "В организации пока нет других сотрудников. Создайте новый аккаунт.";
  } else if (page && page.total > page.items.length) {
    note = `Показаны ${page.items.length} из ${page.total}. Уточните ФИО или телефон.`;
  }
  return note ? (
    <p role="status" className="px-3.5 py-2.5 text-[13px] leading-[18px] text-ui-org-soft">
      {note}
    </p>
  ) : null;
}
