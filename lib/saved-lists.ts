/** Статистика и категории, которые прежние версии сайта сохраняли в браузере. */
const OLD_KEYS = ["kcell-stats-storage", "categories-storage"];

/**
 * Удаляет списки, сохранённые прежними версиями. Теперь данные организации в браузере не хранятся: новая загрузка страницы
 * после смены организации или выхода начинает с пустых списков.
 */
export function forgetSavedLists(): void {
  try {
    for (const key of OLD_KEYS) window.localStorage.removeItem(key);
  } catch {
    // Хранилище закрыто настройками браузера: в нём ничего и нет.
  }
}
