"use client";

import { createContext, useContext, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { useLoaded } from "@/hooks/use-loaded";
import type { RequestFailure } from "@/lib/api-errors";
import { hasOpenRequest } from "@/lib/client-registration/progress";
import type { RegistrationOffice } from "@/lib/client-registration/types";
import { clientRegistrationApi } from "@/lib/client-registration-api";
import { useRegistrationStore } from "@/stores/registration-store";

interface OfficeCatalog {
  /** БЦ, в которые можно зарегистрироваться. */
  offices: readonly RegistrationOffice[];
  loading: boolean;
  /** Сбой обновления прежний список не убирает, поэтому здесь его нет. */
  failure: RequestFailure | null;
  reload: () => void;
}

const Catalog = createContext<OfficeCatalog | null>(null);

/**
 * Город, БЦ и профиль: выбирают из одного списка, и загружается он один раз. Отправленный запрос открывает свой статус:
 * и сразу после отправки, и если вернуться к форме кнопкой браузера.
 */
export function RegistrationSteps({ children }: { children: ReactNode }) {
  const sent = useRegistrationStore(hasOpenRequest);
  const { data, failure, loading, reload } = useLoaded(clientRegistrationApi.offices);
  if (sent) redirect("/register/status");
  return (
    <Catalog.Provider value={{ offices: data ?? [], loading: loading && !data, failure: data ? null : failure, reload }}>{children}</Catalog.Provider>
  );
}

export function useOfficeCatalog(): OfficeCatalog {
  const catalog = useContext(Catalog);
  if (!catalog) throw new Error("useOfficeCatalog работает внутри RegistrationSteps");
  return catalog;
}
