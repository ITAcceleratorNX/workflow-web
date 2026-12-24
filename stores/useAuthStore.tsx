import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AccessSuspension } from "@/lib/access-suspension";
import { clearCreateRequestDrafts, createRequestDraftScope } from "@/lib/create-request-draft";
import { actingAs, type Workspace } from "@/lib/workspace";

interface Office {
    name: string;
    photo?: string | null;
}

interface Company {
    id: number;
    name: string;
}

/** Свой профиль: ответ GET /users/me. */
export interface AuthUser {
    id: number;
    full_name: string;
    phone?: string;
    email?: string;
    email_verified?: boolean;
    /** null — офиса нет: не назначен или идёт работа с другой организацией. */
    office_id: number | null;
    office: Office | null;
    role: string;
    email_notifications: boolean;
    security_notifications: boolean;
    marketing_notifications: boolean;
    push_notifications: boolean;
    service_category_id?: number;
    /** company_id заполнен только у клиентов; null/undefined — компания «Не указана». */
    company_id?: number | null;
    company?: Company | null;
    /** Должность — информационный текст, пользователь заполняет сам. */
    position?: string | null;
    /** Организация, к которой человек относится. */
    organization?: { id: number; name: string } | null;
    /** Вошёл по временному паролю и ещё не сменил его: открыты только смена пароля и выход. */
    must_change_password?: boolean;
}

interface AuthState {
    token: string | null;
    /** Продлевает вход без пароля (lib/session.ts); null — вход до появления сессий. */
    refreshToken: string | null;
    /** Кто вошёл: свой профиль, какую бы организацию Руководитель ни выбрал. */
    account: AuthUser | null;
    /** В каком качестве он сейчас работает: в панели — Администратор её организации. По `role` и `user` открываются разделы. */
    role: string | null;
    user: AuthUser | null;
    isGuest: boolean;
    /** С какой организацией работает Руководитель; null — со своей. Новый вход и выход сбрасывают выбор. */
    workspace: Workspace | null;
    /** Вход закрыт блокировкой организации: /login показывает «Доступ приостановлен», пока его не закроют. */
    suspension: AccessSuspension | null;
    setAuth: (token: string, role: string, user: AuthUser, refreshToken: string | null) => void;
    setTokens: (token: string, refreshToken: string | null) => void;
    setGuestAuth: () => void;
    clearAuth: () => void;
    suspend: (suspension: AccessSuspension) => void;
    dismissSuspension: () => void;
    /** Меняет свой профиль — `account`. */
    updateUser: (updater: Partial<AuthUser> | ((prev: AuthUser | null) => AuthUser | null)) => void;
    /** Меняет выбор на открытой странице. Для другой организации нужна `saveWorkspace` и новая загрузка. */
    setWorkspace: (workspace: Workspace | null) => void;
}

/** То, что остаётся в браузере. `user` и `role` — вошедшего: в каком качестве он работает, решает `workspace`. */
type SavedAuth = Pick<AuthState, "token" | "refreshToken" | "role" | "user" | "isGuest" | "workspace" | "suspension">;

/** Никто не вошёл. Причину блокировки не трогает: экраны ещё раз выходят и после неё. */
const SIGNED_OUT = { token: null, refreshToken: null, account: null, role: null, user: null, isGuest: false, workspace: null };

/** Вошедший и роль, в которой он работает с этой организацией. */
function signedIn(account: AuthUser | null, workspace: Workspace | null) {
    const user = account && actingAs(account, workspace);
    return { account, user, role: user?.role ?? null, workspace };
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            ...SIGNED_OUT,
            suspension: null,

            setAuth: (token, role, user, refreshToken) => {
                const visitor = { ...SIGNED_OUT, token, refreshToken, ...signedIn({ ...user, role }, null) };
                if (createRequestDraftScope(get()) !== createRequestDraftScope(visitor)) clearCreateRequestDrafts();
                set({ ...visitor, suspension: null });
            },

            setTokens: (token, refreshToken) => set({ token, refreshToken }),

            setGuestAuth: () => {
                clearCreateRequestDrafts();
                set({
                    ...SIGNED_OUT,
                    suspension: null,
                    token: "guest-demo",
                    ...signedIn({
                        id: 0,
                        full_name: "Гость (демо)",
                        phone: "+7 000 000 00 00",
                        email: "guest@demo.kz",
                        email_verified: false,
                        office_id: 0,
                        office: { name: "Демо" },
                        role: "client",
                        email_notifications: false,
                        security_notifications: false,
                        marketing_notifications: false,
                        push_notifications: false,
                    }, null),
                    isGuest: true,
                });
            },

            clearAuth: () => {
                clearCreateRequestDrafts();
                set(SIGNED_OUT);
            },

            suspend: (suspension) => {
                get().clearAuth();
                set({ suspension });
            },

            dismissSuspension: () => set({ suspension: null }),

            updateUser: (updater) =>
                set(({ account, workspace }) =>
                    signedIn(typeof updater === "function" ? updater(account) : account && { ...account, ...updater }, workspace),
                ),

            setWorkspace: (workspace) => set(({ account }) => signedIn(account, workspace)),
        }),
        {
            name: "auth-storage", // ключ для localStorage
            partialize: ({ token, refreshToken, account, isGuest, workspace, suspension }): SavedAuth => ({
                token,
                refreshToken,
                role: account?.role ?? null,
                user: account,
                isGuest,
                workspace,
                suspension,
            }),
            merge: (saved, current) => {
                if (!saved) return current;
                const { user, workspace, ...rest } = saved as SavedAuth;
                return { ...current, ...rest, ...signedIn(user, workspace ?? null) };
            },
        }
    )
);

/** Выбор для следующей загрузки. Эта страница до конца работает с прежней организацией: её запросы и экран не смешиваются. */
export function saveWorkspace(workspace: Workspace | null) {
    // Хранилище закрыто настройками браузера: сохранять некуда, вход тоже живёт до закрытия страницы.
    const { name, partialize, storage, version } = useAuthStore.persist?.getOptions() ?? {};
    if (!name || !partialize) return;
    void storage?.setItem(name, { state: { ...partialize(useAuthStore.getState()), workspace }, version });
}
