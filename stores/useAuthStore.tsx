import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AccessSuspension } from "@/lib/access-suspension";
import { clearCreateRequestDrafts, createRequestDraftScope } from "@/lib/create-request-draft";
import type { Workspace } from "@/lib/workspace";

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
    office_id: number;
    office: Office;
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
    updateUser: (updater: Partial<AuthUser> | ((prev: AuthUser | null) => AuthUser | null)) => void;
}

/** Никто не вошёл. Причину блокировки не трогает: экраны ещё раз выходят и после неё. */
const SIGNED_OUT = { token: null, refreshToken: null, role: null, user: null, isGuest: false, workspace: null };

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            ...SIGNED_OUT,
            suspension: null,

            setAuth: (token, role, user, refreshToken) => {
                if (createRequestDraftScope(get()) !== createRequestDraftScope({ token, role, user, isGuest: false })) {
                    clearCreateRequestDrafts();
                }
                set({
                    ...SIGNED_OUT,
                    suspension: null,
                    token,
                    refreshToken,
                    role,
                    user,
                });
            },

            setTokens: (token, refreshToken) => set({ token, refreshToken }),

            setGuestAuth: () => {
                clearCreateRequestDrafts();
                set({
                    ...SIGNED_OUT,
                    suspension: null,
                    token: "guest-demo",
                    role: "client",
                    user: {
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
                    },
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
                set((state) => {
                    if (typeof updater === "function") {
                        return { user: updater(state.user) };
                    }
                    return {
                        user: state.user ? { ...state.user, ...updater } : null,
                    };
                }),
        }),
        {
            name: "auth-storage", // ключ для localStorage
        }
    )
);
