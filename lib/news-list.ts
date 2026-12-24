/** Что стоит на месте ленты новостей. */
export type NewsListState = "loading" | "error" | "empty" | "ready";

/**
 * Состояние ленты по числу загруженных новостей. Уже показанные новости не пропадают, пока лента обновляется, и
 * остаются, если обновить её не удалось.
 */
export function newsListState({ count, loading, error }: {
  count: number;
  loading: boolean;
  error: string | null;
}): NewsListState {
  if (count > 0) return "ready";
  if (loading) return "loading";
  return error ? "error" : "empty";
}

/**
 * Демо-новости видит только гость, и без запроса: без входа сервер новостей не отдаёт. Вошедший получает ответ
 * сервера как есть — пустой список или ошибку, но никогда не выдуманные новости.
 */
export async function loadNews<T>(isGuest: boolean, { demo, load }: { demo: () => T; load: () => Promise<T> }): Promise<T> {
  return isGuest ? demo() : load();
}
