/**
 * Исполнитель отдал подзаявку («Отклонить», «Перенаправить»): заявка остаётся ему видна, только если
 * в ней есть другие его подзаявки. Само действие уже выполнено, поэтому сбой чтения — не его ошибка.
 *
 * null — карточку пора закрыть: заявка больше недоступна (403/404) либо её не удалось перечитать,
 * а на экране остались данные с уже отданной подзаявкой.
 */
export async function reloadReleasedRequest<T>(load: () => Promise<{ data: T }>): Promise<T | null> {
  try {
    return (await load()).data;
  } catch (error) {
    const status = (error as { response?: { status?: number } } | null)?.response?.status;
    if (status !== 403 && status !== 404) console.error("Не удалось обновить заявку:", error);
    return null;
  }
}
