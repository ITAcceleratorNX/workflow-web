import type { OfficeUsage } from "@/lib/organizations/types";

/** «Самал» → «БЦ «Самал»»; название, где «БЦ» уже есть, не меняется. */
export function officeTitle(name: string): string {
  return /^(бц|бизнес-центр)(?=[\s«"]|$)/i.test(name.trim()) ? name.trim() : `БЦ «${name.trim()}»`;
}

/** «Алматы, ул. Весенняя, 12». */
export function officeAddress({ city, address }: { city: string | null; address: string | null }): string {
  return [city, address].filter(Boolean).join(", ");
}

/** Причина сервиса как предложение: точку в конце он не ставит. */
export function asSentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}

/** Последствия архива. Место освобождается, только если их считают: у TMK лимита нет. */
export function archiveConsequences(usage?: OfficeUsage): string {
  const text = "Новые заявки, брони и регистрации в этом БЦ станут недоступны. История сохранится.";
  return usage && !usage.unlimited ? `${text} Освободится одно место.` : text;
}

/** Что будет после восстановления, вместе с будущим счётчиком. */
export function restoreConsequences({ active, limit, unlimited }: OfficeUsage): string {
  const text = "Бизнес-центр вернётся в активный список с прежними настройками.";
  if (unlimited) return text;
  const next = active + 1;
  const one = next % 10 === 1 && next % 100 !== 11;
  return `${text} ${one ? "Будет подключён" : "Будут подключены"} ${next} из ${limit} БЦ.`;
}

/** Место заняли, пока было открыто подтверждение. `reason` — ответ сервиса. */
export function placeTaken(name: string, reason: string): string {
  return `Свободное место уже занято. ${officeTitle(name)} остался в архиве. ${asSentence(reason)}`;
}
