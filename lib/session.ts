import { suspensionOf } from "@/lib/access-suspension";
import { API_BASE_URL } from "@/lib/api-base-url";
import { createSession } from "@/lib/session-core";
import { LEAVING_WAIT_MS, waitAtMost } from "@/lib/wait-at-most";
import { sectionRoot, visitKey } from "@/lib/workspace";
import { useAuthStore } from "@/stores/useAuthStore";

const LOCK_NAME = "workflow-auth-session";

/** Сессия входа сайта: токены лежат в auth-store (localStorage), вкладки продлевают её по очереди. */
const session = createSession({
    apiBaseUrl: API_BASE_URL,
    fetch: (url, init) => fetch(url, init),
    exclusive: (work) =>
        typeof navigator !== "undefined" && navigator.locks
            ? navigator.locks.request(LOCK_NAME, work)
            : work(),
    store: {
        read: () => {
            const { token, refreshToken, isGuest } = useAuthStore.getState();
            // Демо-вход не настоящий: продлевать нечего.
            return isGuest ? { token: null, refreshToken: null } : { token, refreshToken };
        },
        save: ({ token, refreshToken }) => useAuthStore.getState().setTokens(token, refreshToken),
        end: (answer) => {
            const { clearAuth, suspend } = useAuthStore.getState();
            const suspension = suspensionOf(answer);
            if (suspension) suspend(suspension);
            else clearAuth();
            if (typeof window !== "undefined" && window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        },
        sync: async () => {
            await useAuthStore.persist.rehydrate();
        },
    },
});

if (typeof window !== "undefined") {
    // Другая вкладка продлила сессию, вышла или сменила организацию: память этой вкладки догоняет localStorage.
    window.addEventListener("storage", (event) => {
        if (event.key === useAuthStore.persist.getOptions().name) void useAuthStore.persist.rehydrate();
    });
    // Страницу вернули кнопкой «Назад» прямо из памяти браузера: на ней человек и организация, какими они были до ухода.
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) window.location.reload();
    });

    // На экране — данные того, с кем страница открылась. Теперь это другой человек или другая организация: открываем раздел заново.
    let shown: string | null = null;
    // Когда хранилище закрыто настройками браузера, persist нет: других вкладок с этим входом тоже нет.
    useAuthStore.persist?.onHydrate(({ account, workspace }) => {
        shown = visitKey(account, workspace);
    });
    useAuthStore.persist?.onFinishHydration(({ account, workspace }) => {
        if (shown !== null && shown !== visitKey(account, workspace)) {
            window.location.replace(sectionRoot(window.location.pathname));
        }
    });
}

/** Токен для запроса к API: продлённый, если старый истекает. В демо-режиме — 'guest-demo'. */
export async function getAccessToken(): Promise<string | null> {
    const { isGuest, token } = useAuthStore.getState();
    if (isGuest) return token;
    return session.accessToken();
}

/**
 * Сервер ответил 401 на запрос с `usedToken`: продлевает сессию. Вернёт токен для повтора запроса
 * или null; `ended` — сессия завершена и пользователь уже уходит на экран входа.
 */
export function renewAfterUnauthorized(usedToken: string) {
    return session.afterUnauthorized(usedToken);
}

/**
 * Ручной выход: на устройстве — сразу, на сервере — следом, чтобы refresh-токен больше не продлил вход. Экран входа
 * открывается полной загрузкой: в памяти страницы не остаётся списков для того, кто войдёт следующим.
 */
export async function signOut(): Promise<void> {
    const { refreshToken } = useAuthStore.getState();
    useAuthStore.getState().clearAuth();
    await waitAtMost(session.signOutOnServer(refreshToken), LEAVING_WAIT_MS);
    window.location.replace("/login");
}
