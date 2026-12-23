"use client";

import { ConfirmWindow } from "@/components/organizations/confirm-window";
import { officesApi } from "@/lib/offices-api";
import { archiveConsequences, officeTitle } from "@/lib/offices/texts";
import type { OfficeUsage } from "@/lib/organizations/types";

interface ArchiveOfficeWindowProps {
  office: { id: number; name: string };
  /** Занятые места организации. Пока они неизвестны, окно не обещает, что место освободится. */
  usage?: OfficeUsage;
  /** Обновляет данные под окном: после переноса оно закрывается уже над новым списком. */
  refresh: () => Promise<unknown>;
  onClose: () => void;
}

/** «Перенести БЦ в архив?» Удаления БЦ нет: из архива он возвращается со всеми настройками. */
export function ArchiveOfficeWindow({ office, usage, refresh, onClose }: ArchiveOfficeWindowProps) {
  return (
    <ConfirmWindow
      title={`Перенести ${officeTitle(office.name)} в архив?`}
      text={archiveConsequences(usage)}
      label="В архив"
      savingLabel="Перенос…"
      failed="Не удалось перенести БЦ в архив. Повторите попытку."
      send={async () => {
        const result = await officesApi.archive(office.id);
        if (result.ok) await refresh();
        return result;
      }}
      onDone={onClose}
      onRefused={refresh}
      onClose={onClose}
    />
  );
}
