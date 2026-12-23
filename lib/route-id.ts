/** Номер записи из адреса страницы: «7» → 7. Всё остальное — null, спрашивать сервис не о чем. */
export function routeId(value: string | null | undefined): number | null {
  return value && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : null;
}
