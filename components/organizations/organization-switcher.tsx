"use client";

import { useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLoaded } from "@/hooks/use-loaded";
import { useSubmission } from "@/hooks/use-submission";
import { organizationsApi } from "@/lib/organizations-api";
import type { OrganizationSummary } from "@/lib/organizations/types";
import { cn } from "@/lib/utils";
import { workspaceSwitch } from "@/lib/workspace-switch";
import { useAuthStore } from "@/stores/useAuthStore";
import { OrganizationBadgeButton } from "./organization-badge";
import { SwitchRefusedWindow } from "./switch-refused-window";

const MENU_ITEM = "h-10 shrink-0 gap-0 rounded-xl px-[18px] text-[15px] font-semibold leading-[18px]";

interface OrganizationSwitcherProps {
  /** Организация, с которой идёт работа. */
  name: string;
  /** Меню открывается от этого края плашки. */
  align?: "start" | "end";
}

/** Выбор рабочей организации: его видит только Руководитель. После выбора раздел открывается заново. */
export function OrganizationSwitcher({ name, align = "end" }: OrganizationSwitcherProps) {
  const { saving, submit } = useSubmission();
  const [refused, setRefused] = useState<{ organization: OrganizationSummary; blocked: boolean } | null>(null);
  /** Сервис подтвердил выбор, страница уже открывается заново. */
  const [leaving, setLeaving] = useState(false);
  const busy = saving || leaving;

  const choose = async (organization: OrganizationSummary) => {
    const result = await submit(() => workspaceSwitch.select(organization.id));
    if (!result) return;
    if (result.ok) {
      setRefused(null);
      setLeaving(true);
    } else {
      setRefused({ organization, blocked: result.code === "ORGANIZATION_BLOCKED" });
    }
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild disabled={busy}>
          <OrganizationBadgeButton title={name} aria-label={`Рабочая организация: ${name}`} aria-busy={busy}>
            <span className="truncate">{name}</span>
            {busy ? (
              <Loader2 className="size-4 shrink-0 animate-spin" />
            ) : (
              <ChevronDown strokeWidth={1.6} className="size-4 shrink-0" />
            )}
          </OrganizationBadgeButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={align}
          sideOffset={11}
          className="flex max-h-[min(440px,var(--radix-dropdown-menu-content-available-height))] w-[300px] flex-col gap-2 overflow-y-auto rounded-xl border-ui-org-menu-line bg-ui-org-menu p-4 text-ui-fg shadow-2xl"
        >
          <DropdownMenuLabel className="p-0 text-sm font-medium leading-[17px] text-ui-fg/60">Рабочая организация</DropdownMenuLabel>
          <OrganizationItems onChoose={choose} />
        </DropdownMenuContent>
      </DropdownMenu>
      {refused ? (
        <SwitchRefusedWindow
          current={name}
          target={refused.organization.name}
          blocked={refused.blocked}
          saving={saving}
          onRetry={() => choose(refused.organization)}
          onClose={() => setRefused(null)}
        />
      ) : null}
    </>
  );
}

/** Список загружается при каждом открытии: организацию могли переименовать или заблокировать. */
function OrganizationItems({ onChoose }: { onChoose: (organization: OrganizationSummary) => void }) {
  const { data: organizations, failure, reload } = useLoaded(organizationsApi.list);
  const chosenId = useAuthStore(({ workspace, account }) => workspace?.organizationId ?? account?.organization?.id);

  if (!organizations) {
    return failure ? (
      <>
        <p role="alert" className="text-[15px] leading-[21px]">
          Не удалось загрузить организации
        </p>
        <DropdownMenuItem
          className={cn(MENU_ITEM, "justify-center bg-ui-org-accent focus:bg-ui-org-accent focus:text-ui-fg focus:brightness-110")}
          onSelect={(event) => {
            event.preventDefault();
            reload();
          }}
        >
          Повторить
        </DropdownMenuItem>
      </>
    ) : (
      <p role="status" className="flex h-10 items-center text-[15px] text-ui-fg/60">
        Загрузка…
      </p>
    );
  }

  return organizations.map((organization) => {
    const chosen = organization.id === chosenId;
    const blocked = organization.status === "blocked";
    return (
      <DropdownMenuItem
        key={organization.id}
        role="menuitemradio"
        aria-checked={chosen}
        disabled={blocked}
        title={organization.name}
        onSelect={() => {
          if (!chosen) onChoose(organization);
        }}
        className={cn(
          MENU_ITEM,
          "focus:bg-ui-fg/10 focus:text-ui-fg",
          chosen && "text-ui-org-link focus:text-ui-org-link",
          blocked && "w-fit max-w-full bg-ui-org-line text-ui-org-disabled data-[disabled]:opacity-100",
        )}
      >
        <span className="truncate">{organization.name}</span>
        {blocked ? (
          <span className="shrink-0 whitespace-pre">{"  ·  Заблокирована"}</span>
        ) : chosen ? (
          <span className="shrink-0 whitespace-pre">{"     ·     Выбрана"}</span>
        ) : null}
      </DropdownMenuItem>
    );
  });
}
