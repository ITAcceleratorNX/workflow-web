"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAdminPanelEntry } from "@/hooks/use-admin-panel-entry";
import { organizationsApi } from "@/lib/organizations-api";
import { appointmentNotice } from "@/lib/organizations/card";
import type { AppointedAdministrator, IssuedPassword, OrganizationCard } from "@/lib/organizations/types";
import { reveal } from "@/lib/reveal";
import { renamed } from "@/lib/workspace";
import { workspaceSwitch } from "@/lib/workspace-switch";
import { useAuthStore } from "@/stores/useAuthStore";
import { ChangeOrganizationWindow } from "./change-organization-window";
import { ConfirmWindow } from "./confirm-window";
import { AccessPanel, AdministratorsPanel, OfficesPanel } from "./organization-panels";
import { OrganizationStatusBadge } from "./organization-status";
import { Notice } from "./organization-window";
import { ReplaceAdministratorWindow } from "./replace-administrator-window";
import { AccessOwner, TemporaryPasswordWindow } from "./temporary-password-window";

type CardAction = "change" | "replace" | "password" | "block" | "restore";

/** Временный пароль на один показ: после закрытия окна его нет нигде. `appointed` — его выдали при замене. */
interface ShownPassword extends IssuedPassword {
  appointed: boolean;
}

interface OrganizationDetailsProps {
  organization: OrganizationCard;
  /** Карточка из ответа сервиса на действие. */
  onChanged: (organization: OrganizationCard) => void;
  /** Действие не удалось, и данные на экране могли устареть. */
  onStale: () => void;
}

/** Содержимое карточки и окна её действий. */
export function OrganizationDetails({ organization, onChanged, onStale }: OrganizationDetailsProps) {
  const [action, setAction] = useState<CardAction | null>(null);
  const [password, setPassword] = useState<ShownPassword | null>(null);
  const [notice, setNotice] = useState("");
  const panel = useAdminPanelEntry(organization.id, onStale);

  const start = (next: CardAction) => {
    setNotice("");
    setAction(next);
  };
  const close = () => setAction(null);
  const finish = (changed: OrganizationCard, message = "") => {
    close();
    onChanged(changed);
    setNotice(message);
  };

  /** С этой организацией могли работать: в шапке — её новое название, а у заблокированной выбор снимается. */
  const showChanged = (changed: OrganizationCard) => {
    finish(changed);
    const { workspace, setWorkspace } = useAuthStore.getState();
    if (workspace?.organizationId === changed.id) setWorkspace(renamed(workspace, changed));
  };
  const showBlocked = (blocked: OrganizationCard) => {
    finish(blocked);
    workspaceSwitch.release(blocked.id);
  };
  const showReplaced = (replaced: AppointedAdministrator, isNewPerson: boolean) => {
    const { temporary_password, ...card } = replaced;
    finish(card, appointmentNotice(replaced, isNewPerson));
    if (temporary_password !== undefined) setPassword({ user_id: card.admins[0].id, temporary_password, appointed: true });
  };
  const showIssued = (issued: IssuedPassword) => {
    close();
    setPassword({ ...issued, appointed: false });
    // Администратора тем временем могли сменить: его телефон — из новой карточки.
    onStale();
  };

  const { id, name, status, usage, admins } = organization;
  const editable = !usage.unlimited && status === "active";

  return (
    <>
      <header className="flex min-h-[35px] flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="min-w-0 break-words text-[26px] font-semibold leading-[35px]">{name}</h1>
          <OrganizationStatusBadge status={status} />
        </div>
        {status === "active" ? (
          <Button variant="org-accent" size="org" disabled={panel.entering} onClick={panel.enter}>
            Открыть панель Администратора
          </Button>
        ) : null}
      </header>
      {panel.message ? <Notice tone="failed">{panel.message}</Notice> : null}
      <AdministratorsPanel
        organization={organization}
        onReplace={editable ? () => start("replace") : undefined}
        onIssuePassword={editable && admins[0]?.must_change_password ? () => start("password") : undefined}
      />
      <OfficesPanel organization={organization} onChange={editable ? () => start("change") : undefined} />
      {usage.unlimited ? null : (
        <AccessPanel status={status} onBlock={() => start("block")} onRestore={() => start("restore")} />
      )}
      {notice && !password ? (
        <Notice ref={reveal} tone="done">
          {notice}
        </Notice>
      ) : null}

      {action === "change" ? (
        <ChangeOrganizationWindow organization={organization} onClose={close} onChanged={showChanged} onRefused={onStale} />
      ) : null}
      {action === "replace" ? (
        <ReplaceAdministratorWindow organization={organization} onClose={close} onReplaced={showReplaced} onRefused={onStale} />
      ) : null}
      {action === "password" ? (
        <ConfirmWindow
          title="Выдать новый временный пароль?"
          text="Прежний пароль Администратора перестанет действовать, а его сеансы завершатся."
          label="Выдать пароль"
          savingLabel="Выдача…"
          failed="Не удалось выдать пароль. Повторите попытку."
          send={() => organizationsApi.issuePassword(id)}
          onDone={showIssued}
          onRefused={onStale}
          onClose={close}
        />
      ) : null}
      {action === "block" ? (
        <ConfirmWindow
          danger
          title={`Заблокировать «${name}»?`}
          text="Все сеансы пользователей завершатся. Вход и регистрация станут недоступны. Данные организации сохранятся."
          label="Заблокировать"
          savingLabel="Блокировка…"
          failed="Не удалось заблокировать организацию. Повторите попытку."
          send={() => organizationsApi.block(id)}
          onDone={showBlocked}
          onRefused={onStale}
          onClose={close}
        />
      ) : null}
      {action === "restore" ? (
        <ConfirmWindow
          title={`Восстановить доступ к «${name}»?`}
          text="Сотрудники снова смогут войти и зарегистрироваться. Архивные БЦ останутся в архиве."
          label="Восстановить"
          savingLabel="Восстановление…"
          failed="Не удалось восстановить доступ. Повторите попытку."
          send={() => organizationsApi.unblock(id)}
          onDone={(restored) => finish(restored, "Доступ восстановлен. Архивные БЦ остались в архиве.")}
          onRefused={onStale}
          onClose={close}
        />
      ) : null}
      {password ? (
        <TemporaryPasswordWindow
          {...(password.appointed
            ? {
                title: "Администратор заменён",
                look: "wide" as const,
                warning: "Пароль показывается только один раз. Скопируйте его перед закрытием окна и передайте новому Администратору.",
              }
            : { title: "Новый временный пароль" })}
          phone={admins.find((admin) => admin.id === password.user_id)?.phone}
          password={password.temporary_password}
          onClose={() => setPassword(null)}
        >
          {password.appointed ? <p className="break-words text-[15px] leading-[21px] text-ui-fg/80">{notice}</p> : <AccessOwner>{name}</AccessOwner>}
        </TemporaryPasswordWindow>
      ) : null}
    </>
  );
}
