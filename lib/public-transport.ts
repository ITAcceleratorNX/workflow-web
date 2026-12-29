import { API_BASE_URL } from "@/lib/api-base-url";
import { failureFromResponse } from "@/lib/api-errors";
import type { ApiTransport } from "@/lib/api-transport";

/**
 * Запросы того, кто ещё не вошёл: без сессии и её продления. `apiTransport` здесь не годится: 401 он считает концом
 * сессии и уводит на вход, а у регистрации свой токен и свой выход из этого положения.
 */
export const publicTransport: ApiTransport = async (path, { body, params, headers, ...init } = {}) => {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  try {
    const response = await fetch(`${API_BASE_URL}${path}${query}`, {
      ...init,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    // У 204 и у ответа прокси вместо сервиса тела JSON нет.
    const data = await response.json().catch(() => undefined);
    return response.ok ? { ok: true, data } : failureFromResponse(response.status, data, response.headers.get("Retry-After"));
  } catch {
    if (init.signal?.aborted) return { ok: false, error: "Запрос отменён", aborted: true };
    return { ok: false, error: "Нет соединения с сервером" };
  }
};
