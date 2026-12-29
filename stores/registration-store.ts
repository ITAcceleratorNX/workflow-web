import { create } from "zustand";
import { persist } from "zustand/middleware";

import { registrationProgress, type RegistrationProgress } from "@/lib/client-registration/progress";
import { REGISTRATION_STORAGE_KEY, registrationStorage, savedProgress } from "@/lib/client-registration/saved-progress";

/** На сервере и при запрете хранения данных регистрация живёт до перезагрузки страницы. */
function browserStorage() {
  try {
    return registrationStorage(localStorage, sessionStorage);
  } catch {
    return undefined;
  }
}

export const useRegistrationStore = create<RegistrationProgress>()(
  persist(registrationProgress, { name: REGISTRATION_STORAGE_KEY, storage: browserStorage(), partialize: savedProgress }),
);
