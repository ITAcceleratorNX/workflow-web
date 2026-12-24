"use client";

import { useState } from "react";
import { Notice, OrganizationWindow, WindowField, WindowForm, WindowSubmit } from "@/components/organizations/organization-window";
import { useOrganizationForm } from "@/hooks/use-organization-form";
import type { ApiResponse } from "@/lib/api-transport";
import { officesApi } from "@/lib/offices-api";
import { changeOfficeForm, newOfficeForm } from "@/lib/offices/form";
import type { ManagedOffice, NewOffice, OfficePhoto } from "@/lib/offices/types";
import { timeOfDay } from "@/lib/offices/working-hours";
import { OfficeExtraFields } from "./office-extra-fields";
import { PhotoField } from "./photo-field";

interface OfficeWindowProps {
  /** Обновляет список под окном, если действие прошло: окно закрывается уже над ним. */
  thenRefresh: (result: ApiResponse<ManagedOffice>) => Promise<ApiResponse<ManagedOffice>>;
  onClose: () => void;
  onRefused: () => void;
}

/** «Добавить офис». Категории услуг к нему добавляет сервис. */
export function CreateOfficeWindow({ thenRefresh, onClose, onCreated, onRefused }: OfficeWindowProps & { onCreated: () => void }) {
  const [photo, setPhoto] = useState<OfficePhoto>();
  const { field, message, saving, submit } = useOrganizationForm(newOfficeForm, {
    send: async (office) => thenRefresh(await officesApi.create(office, photo)),
    onDone: onCreated,
    onRefused,
  });

  return (
    <OrganizationWindow title="Добавить офис" onEscape={saving ? undefined : onClose}>
      <WindowForm onSubmit={submit}>
        <OfficeFields field={field} />
        <PhotoField value={photo} disabled={saving} onChange={setPhoto} />
        {message ? <Notice tone="failed">{message}</Notice> : null}
        <WindowSubmit label="Добавить офис" savingLabel="Добавление…" saving={saving} onCancel={onClose} />
      </WindowForm>
    </OrganizationWindow>
  );
}

/** «Редактировать офис». */
export function ChangeOfficeWindow({ office, thenRefresh, onClose, onRefused }: OfficeWindowProps & { office: ManagedOffice }) {
  // Форма помнит значения, с которыми открылась: список под окном может обновиться.
  const [form] = useState(() => changeOfficeForm(office));
  const [photo, setPhoto] = useState<OfficePhoto>();
  const { change, field, fields, message, saving, submit } = useOrganizationForm(form, {
    send: async (changed) =>
      Object.keys(changed).length || photo !== undefined
        ? thenRefresh(await officesApi.change(office.id, changed, photo))
        : { ok: true, data: office },
    onDone: onClose,
    onRefused,
  });

  return (
    <OrganizationWindow title="Редактировать офис" onEscape={saving ? undefined : onClose}>
      <WindowForm onSubmit={submit}>
        <OfficeFields field={field} />
        <PhotoField current={office.photo} value={photo} disabled={saving} onChange={setPhoto} />
        <OfficeExtraFields fields={fields} field={field} change={change} />
        {message ? <Notice tone="failed">{message}</Notice> : null}
        <WindowSubmit
          label="Сохранить изменения"
          savingLabel="Сохранение…"
          saving={saving}
          className="sm:px-[26px]"
          onCancel={onClose}
        />
      </WindowForm>
    </OrganizationWindow>
  );
}

interface FieldState {
  value: string;
  error?: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}

/** Поля обеих форм. */
function OfficeFields({ field }: { field: (name: keyof NewOffice) => FieldState }) {
  return (
    <>
      <WindowField label="Название офиса" maxLength={255} {...field("name")} />
      <WindowField label="Город" maxLength={255} {...field("city")} />
      <WindowField label="Адрес" maxLength={255} {...field("address")} />
      <div className="grid grid-cols-2 items-start gap-3">
        <TimeField label="Начало работы" {...field("working_hours_start")} />
        <TimeField label="Конец работы" {...field("working_hours_end")} />
      </div>
    </>
  );
}

/** Время в любой привычной записи; когда из поля уходят, «930» становится «09:30». */
function TimeField({ label, ...field }: FieldState & { label: string }) {
  const { value, error, onChange } = field;
  const tidy = () => {
    const time = timeOfDay(value);
    if (time !== null && time !== value && !error) onChange(time);
  };
  return <WindowField label={label} inputMode="numeric" maxLength={8} onBlur={tidy} {...field} />;
}
