"use client";

import { useState } from "react";
import { useOrganizationForm } from "@/hooks/use-organization-form";
import { organizationsApi } from "@/lib/organizations-api";
import { newOrganizationForm } from "@/lib/organizations/form";
import type { CreatedOrganization } from "@/lib/organizations/types";
import { formatPhone } from "@/lib/phone-utils";
import { newRequestId } from "@/lib/request-id";
import { Notice, OrganizationWindow, WindowField, WindowForm, WindowSubmit } from "./organization-window";

interface CreateOrganizationWindowProps {
  onClose: () => void;
  onCreated: (organization: CreatedOrganization) => void;
  /** Не создана или ответ не дошёл: тогда организация могла и появиться. */
  onRefused: () => void;
}

/** «Создать организацию»: сама организация и её первый Администратор. */
export function CreateOrganizationWindow({ onClose, onCreated, onRefused }: CreateOrganizationWindowProps) {
  const [formKey] = useState(() => newRequestId());
  const { change, field, message, saving, submit } = useOrganizationForm(newOrganizationForm, {
    send: (organization) => organizationsApi.create(organization, formKey),
    onDone: onCreated,
    onRefused,
  });

  return (
    <OrganizationWindow title="Создать организацию" onEscape={saving ? undefined : onClose}>
      <WindowForm onSubmit={submit}>
        <WindowField label="Название организации" maxLength={255} {...field("name")} />
        <WindowField label="ФИО Администратора" maxLength={255} {...field("admin_full_name")} />
        <WindowField
          label="Телефон"
          type="tel"
          {...field("admin_phone")}
          onChange={(value) => change("admin_phone", formatPhone(value))}
        />
        <WindowField label="Лимит БЦ" inputMode="numeric" {...field("office_limit")} />
        {message ? <Notice tone="failed">{message}</Notice> : null}
        <WindowSubmit label="Создать" savingLabel="Создание…" saving={saving} onCancel={onClose} />
      </WindowForm>
    </OrganizationWindow>
  );
}
