"use client";

import { Button } from "@/components/ui/button";
import { OrganizationWindow, WindowActions, WindowForm, WindowSubmit } from "./organization-window";

interface SwitchRefusedWindowProps {
  /** С какой организацией Руководитель продолжает работать. */
  current: string;
  target: string;
  /** Организацию заблокировали, пока список был открыт: повтор не поможет. */
  blocked: boolean;
  saving: boolean;
  onRetry: () => Promise<void>;
  onClose: () => void;
}

/** Организация не сменилась: прежний выбор остаётся, переход можно повторить. */
export function SwitchRefusedWindow({ current, target, blocked, saving, onRetry, onClose }: SwitchRefusedWindowProps) {
  const stays = `Вы продолжаете работать в ${current}.`;
  return (
    <OrganizationWindow
      look="question"
      title="Не удалось сменить организацию"
      text={blocked ? `${stays} Организация «${target}» заблокирована.` : `${stays} Попробуйте перейти в «${target}» ещё раз.`}
      onEscape={saving ? undefined : onClose}
    >
      {blocked ? (
        <WindowActions>
          <Button type="button" variant="org-raised" size="org-window" onClick={onClose}>
            Закрыть
          </Button>
        </WindowActions>
      ) : (
        <WindowForm onSubmit={onRetry}>
          <WindowSubmit look="question" label="Повторить" savingLabel="Переход…" saving={saving} onCancel={onClose} />
        </WindowForm>
      )}
    </OrganizationWindow>
  );
}
