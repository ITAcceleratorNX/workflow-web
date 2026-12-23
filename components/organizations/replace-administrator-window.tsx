"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useOrganizationForm } from "@/hooks/use-organization-form";
import { organizationsApi } from "@/lib/organizations-api";
import { employeeForm, newAdministratorForm } from "@/lib/organizations/form";
import type { AdministratorCandidate, AppointedAdministrator, NextAdministrator, OrganizationCard } from "@/lib/organizations/types";
import { formatPhone } from "@/lib/phone-utils";
import { CandidateSelect } from "./candidate-select";
import { Notice, OrganizationWindow, WindowField, WindowForm, WindowSubmit } from "./organization-window";

const PEOPLE = [
  { value: "employee", label: "Сотрудник организации" },
  { value: "new", label: "Новый аккаунт" },
] as const;

interface ReplaceAdministratorWindowProps {
  organization: OrganizationCard;
  onClose: () => void;
  /** `isNewPerson` — назначали по ФИО и телефону, а не выбирали сотрудника. */
  onReplaced: (organization: AppointedAdministrator, isNewPerson: boolean) => void;
  onRefused: () => void;
}

/** «Заменить Администратора»: на сотрудника организации или на нового человека. */
export function ReplaceAdministratorWindow({ organization, onClose, onReplaced, onRefused }: ReplaceAdministratorWindowProps) {
  const [person, setPerson] = useState<(typeof PEOPLE)[number]["value"]>("employee");
  const [candidate, setCandidate] = useState<AdministratorCandidate | null>(null);
  const isNew = person === "new";

  const handlers = {
    send: (administrator: NextAdministrator) => organizationsApi.replaceAdministrator(organization.id, administrator),
    onDone: (replaced: AppointedAdministrator) => onReplaced(replaced, isNew),
    onRefused,
  };
  const employee = useOrganizationForm(employeeForm, handlers);
  const newcomer = useOrganizationForm(newAdministratorForm, handlers);
  const { message, saving, submit } = isNew ? newcomer : employee;

  const [administrator] = organization.admins;
  const text = administrator
    ? `Сейчас организацией «${organization.name}» управляет ${administrator.full_name}.`
    : `У организации «${organization.name}» сейчас нет Администратора.`;

  return (
    <OrganizationWindow look="wide" title="Заменить Администратора" text={text} onEscape={saving ? undefined : onClose}>
      <WindowForm onSubmit={submit}>
        <SegmentedControl
          tone="org"
          fill
          ariaLabel="Кого назначить"
          options={PEOPLE}
          value={person}
          onChange={(next) => {
            if (!saving) setPerson(next);
          }}
        />
        {isNew ? (
          <>
            <WindowField tall label="ФИО нового Администратора" maxLength={255} {...newcomer.field("full_name")} />
            <WindowField
              tall
              label="Номер телефона"
              type="tel"
              {...newcomer.field("phone")}
              onChange={(value) => newcomer.change("phone", formatPhone(value))}
            />
            <p className="text-sm leading-[17px] text-ui-org-soft">
              После подтверждения скопируйте временный пароль и передайте его новому Администратору.
            </p>
          </>
        ) : (
          <CandidateSelect
            organizationId={organization.id}
            value={candidate}
            error={employee.errors.user_id}
            disabled={saving}
            onChange={(chosen) => {
              setCandidate(chosen);
              employee.change("user_id", String(chosen.id));
            }}
          />
        )}
        {administrator ? (
          <Notice tone="warning">Сеансы прежнего Администратора завершатся. История работы сохранится.</Notice>
        ) : null}
        {message ? <Notice tone="failed">{message}</Notice> : null}
        <WindowSubmit
          label={isNew ? "Подтвердить замену" : "Подтвердить"}
          savingLabel="Замена…"
          saving={saving}
          onCancel={onClose}
        />
      </WindowForm>
    </OrganizationWindow>
  );
}
