"use client";

import { useState } from "react";
import { useOrganizationForm } from "@/hooks/use-organization-form";
import { organizationsApi } from "@/lib/organizations-api";
import { officesOverLimit } from "@/lib/organizations/card";
import { changeOrganizationForm } from "@/lib/organizations/form";
import type { OrganizationCard } from "@/lib/organizations/types";
import { Notice, OrganizationWindow, WindowField, WindowForm, WindowSubmit } from "./organization-window";

interface ChangeOrganizationWindowProps {
  organization: OrganizationCard;
  onClose: () => void;
  onChanged: (organization: OrganizationCard) => void;
  onRefused: () => void;
}

/** «Редактировать организацию»: название и лимит БЦ. */
export function ChangeOrganizationWindow({ organization, onClose, onChanged, onRefused }: ChangeOrganizationWindowProps) {
  // Форма помнит значения, с которыми открылась: карточка под окном может обновиться.
  const [form] = useState(() => changeOrganizationForm(organization));
  const { field, fields, message, saving, submit } = useOrganizationForm(form, {
    send: async (change) =>
      Object.keys(change).length ? organizationsApi.change(organization.id, change) : { ok: true, data: organization },
    onDone: onChanged,
    onRefused,
  });
  const excess = officesOverLimit(organization.usage, fields.office_limit);
  const limit = field("office_limit");

  return (
    <OrganizationWindow title="Редактировать организацию" onEscape={saving ? undefined : onClose}>
      <WindowForm onSubmit={submit}>
        <WindowField label="Название организации" maxLength={255} {...field("name")} />
        <WindowField label="Лимит БЦ" inputMode="numeric" {...limit} error={excess ? undefined : limit.error} />
        {excess ? <Notice tone="failed">Сначала архивируйте {excess} БЦ</Notice> : null}
        {message ? <Notice tone="failed">{message}</Notice> : null}
        <WindowSubmit label="Сохранить" savingLabel="Сохранение…" saving={saving} disabled={excess > 0} onCancel={onClose} />
      </WindowForm>
    </OrganizationWindow>
  );
}
