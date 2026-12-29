"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { AuthScreen } from "@/components/auth/auth-screen";
import { CatalogState } from "@/components/registration/catalog-state";
import { useOfficeCatalog } from "@/components/registration/registration-steps";
import { SearchField } from "@/components/registration/search-field";
import { citiesOf, findCities } from "@/lib/client-registration/search";
import { useRegistrationStore } from "@/stores/registration-store";

export function CityStep() {
  const chooseCity = useRegistrationStore((state) => state.chooseCity);
  const [query, setQuery] = useState("");
  const { offices, loading, failure, reload } = useOfficeCatalog();
  const cities = findCities(citiesOf(offices), query);

  return (
    <AuthScreen title="Выберите город" subtitle="В списке только города с доступными бизнес-центрами." back="/register">
      <SearchField value={query} onChange={setQuery} placeholder="Название города" className="mt-5" />
      {loading ? (
        <div role="status" aria-label="Загружаем города" className="mt-[15px] space-y-2.5">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-14 rounded-xl bg-ui-auth-field" />
          ))}
        </div>
      ) : cities.length ? (
        <ul className="mt-[15px] space-y-2.5">
          {cities.map((city) => (
            <li key={city}>
              <Link
                href="/register/office"
                onClick={() => chooseCity(city)}
                className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-ui-auth-card px-4 py-3 text-base font-medium leading-[21px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ui-auth-link active:opacity-80"
              >
                <span className="min-w-0 break-words">{city}</span>
                <ChevronRight aria-hidden strokeWidth={1.9} className="size-5 shrink-0 text-ui-auth-muted" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <CatalogState
          failure={failure}
          onReload={reload}
          query={query}
          onClear={() => setQuery("")}
          notFound={{ title: "Город не найден", text: "Проверьте название города" }}
          empty={{ title: "Нет доступных городов", text: "Сейчас регистрация закрыта. Попробуйте позже." }}
        />
      )}
    </AuthScreen>
  );
}
