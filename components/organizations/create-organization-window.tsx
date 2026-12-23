"use client";

import { useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useCreateOrganization } from "@/hooks/use-create-organization";
import type { OrganizationField } from "@/lib/organizations/form";
import type { CreatedOrganization } from "@/lib/organizations/types";
import { formatPhone } from "@/lib/phone-utils";
import { OrganizationWindow, WindowActions, WindowField, WindowNotice } from "./organization-window";

interface CreateOrganizationWindowProps {
  onClose: () => void;
  onCreated: (organization: CreatedOrganization) => void;
  onRefused: () => void;
}

/** «Создать организацию»: сама организация и её первый Администратор. */
export function CreateOrganizationWindow({ onClose, onCreated, onRefused }: CreateOrganizationWindowProps) {
  const form = useCreateOrganization(onCreated, onRefused);
  const field = (name: OrganizationField) => ({
    value: form.fields[name],
    error: form.errors[name],
    onChange: (value: string) => form.change(name, value),
    readOnly: form.saving,
  });

  const element = useRef<HTMLFormElement>(null);
  const submit = async (event: FormEvent) => {
    await form.submit(event);
    requestAnimationFrame(() => element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };

  return (
    <OrganizationWindow title="Создать организацию" onEscape={form.saving ? undefined : onClose}>
      <form ref={element} onSubmit={submit} noValidate className="flex flex-col gap-[17px]">
        <WindowField label="Название организации" maxLength={255} {...field("name")} />
        <WindowField label="ФИО Администратора" maxLength={255} {...field("admin_full_name")} />
        <WindowField
          label="Телефон"
          type="tel"
          {...field("admin_phone")}
          onChange={(value) => form.change("admin_phone", formatPhone(value))}
        />
        <WindowField label="Лимит БЦ" inputMode="numeric" {...field("office_limit")} />
        {form.message ? <WindowNotice tone="failed">{form.message}</WindowNotice> : null}
        <WindowActions>
          {form.saving ? (
            <Button type="submit" size="org-window" disabled className="select-none bg-ui-org-line font-semibold text-ui-org-disabled disabled:opacity-100">
              Создание…
            </Button>
          ) : (
            <>
              <Button type="button" variant="org-neutral" size="org" onClick={onClose}>
                Отмена
              </Button>
              <Button type="submit" variant="org-accent" size="org">
                Создать
              </Button>
            </>
          )}
        </WindowActions>
      </form>
    </OrganizationWindow>
  );
}
