import type { AppointedAdministrator, OfficeUsage } from "./types";

/** Сколько БЦ нужно архивировать, чтобы хватило набранного лимита. Пока набрано не число — 0. */
export function officesOverLimit({ active }: OfficeUsage, limit: string): number {
  return /^\d+$/.test(limit.trim()) ? Math.max(0, active - Math.max(1, Number(limit))) : 0;
}

/**
 * Сообщение в карточке после замены. У нового человека без пароля в ответе — почему его нет: номер принадлежал
 * сотруднику этой организации, или замену выполнила прежняя отправка, ответ на которую потерялся.
 */
export function appointmentNotice({ name, admins: [administrator], temporary_password }: AppointedAdministrator, isNewPerson: boolean): string {
  const appointed = `${administrator.full_name} — новый Администратор организации «${name}».`;
  if (!isNewPerson || temporary_password !== undefined) return appointed;
  return administrator.must_change_password
    ? `${appointed} Временный пароль уже выдан и повторно не показывается: выдайте новый.`
    : `${appointed} Этот номер был у сотрудника организации, его пароль остался прежним.`;
}
