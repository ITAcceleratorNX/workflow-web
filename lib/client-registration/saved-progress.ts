import type { PersistStorage } from "zustand/middleware";

import type { RegistrationProgress } from "@/lib/client-registration/progress";

type Saved = Partial<RegistrationProgress>;

/** Ключ в браузере. Подтверждение и запрос читает ещё и скрипт главной страницы — `components/home/home-redirect.tsx`. */
export const REGISTRATION_STORAGE_KEY = "client-registration";

/** Что регистрация помнит в браузере: всё, кроме паролей. */
export const savedProgress = ({ confirmation, request, phone, resendAt, invitation, city, office, profile }: RegistrationProgress): Saved => ({
  confirmation,
  request,
  phone,
  resendAt,
  invitation,
  city,
  office,
  profile: { ...profile, password: "", repeatedPassword: "" },
});

/**
 * Подтверждённый номер и отправленный запрос ждут решения днями — их хранит `lasting`. Остальное хранит `tab`, пока
 * открыта вкладка: телефон может выгрузить её, когда клиент уходит за кодом в SMS, а на чужом компьютере данные
 * не остаются.
 */
export function registrationStorage(lasting: Storage, tab: Storage): PersistStorage<Saved> {
  const read = (storage: Storage, name: string): Saved | null => JSON.parse(storage.getItem(name) ?? "null");
  return {
    getItem: (name) => {
      const sent = read(lasting, name);
      const draft = read(tab, name);
      return sent || draft ? { state: { ...draft, ...sent } } : null;
    },
    setItem: (name, { state: { confirmation, request, ...draft } }) => {
      lasting.setItem(name, JSON.stringify({ confirmation, request }));
      tab.setItem(name, JSON.stringify(draft));
    },
    removeItem: (name) => {
      lasting.removeItem(name);
      tab.removeItem(name);
    },
  };
}
