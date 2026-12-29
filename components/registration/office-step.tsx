"use client";

import { useState } from "react";
import { redirect, useRouter } from "next/navigation";

import { AuthButton, AuthLink } from "@/components/auth/auth-button";
import { AuthScreen } from "@/components/auth/auth-screen";
import { CatalogState } from "@/components/registration/catalog-state";
import { CityPicker } from "@/components/registration/city-picker";
import { OfficeCardSkeleton, OfficeOption } from "@/components/registration/office-card";
import { useOfficeCatalog } from "@/components/registration/registration-steps";
import { SearchField } from "@/components/registration/search-field";
import { confirmedToken } from "@/lib/client-registration/progress";
import { citiesOf, findOffices } from "@/lib/client-registration/search";
import { useRegistrationStore } from "@/stores/registration-store";

export function OfficeStep() {
  const router = useRouter();
  const city = useRegistrationStore((state) => state.city);
  const chosenId = useRegistrationStore((state) => state.office?.id);
  const confirmed = useRegistrationStore((state) => confirmedToken(state) !== null);
  const chooseCity = useRegistrationStore((state) => state.chooseCity);
  const chooseOffice = useRegistrationStore((state) => state.chooseOffice);
  const [query, setQuery] = useState("");
  const { offices, loading, failure, reload } = useOfficeCatalog();

  if (!city) redirect("/register/city");

  const found = findOffices(offices, city, query);
  // Выбранный БЦ могли закрыть: в свежем списке его нет, и продолжать с ним нельзя.
  const chosen = offices.some(({ id }) => id === chosenId);

  const changeCity = (next: string) => {
    if (next !== city) setQuery("");
    chooseCity(next);
  };

  return (
    <AuthScreen
      title="Выберите БЦ"
      // БЦ из приглашения меняют и до проверки номера: тогда шаг до и после этого — телефон.
      back={confirmed ? "/register/city" : "/register"}
      footer={
        found.length ? (
          <AuthButton onClick={() => router.push(confirmed ? "/register/profile" : "/register")} disabled={!chosen} idle="neutral">
            Продолжить
          </AuthButton>
        ) : null
      }
    >
      <CityPicker city={city} cities={citiesOf(offices)} onChoose={changeCity} />
      <SearchField value={query} onChange={setQuery} placeholder="Название или адрес БЦ" className="mt-2.5" />
      {loading ? (
        <div role="status" aria-label="Загружаем бизнес-центры" className="mt-[15px] space-y-3">
          <OfficeCardSkeleton />
          <OfficeCardSkeleton />
          <OfficeCardSkeleton />
        </div>
      ) : (
        <>
          {found.length ? (
            <div role="radiogroup" aria-label="Бизнес-центр" className="mt-[15px] space-y-3">
              {found.map((office) => (
                <OfficeOption key={office.id} office={office} chosen={office.id === chosenId} onChoose={() => chooseOffice(office)} />
              ))}
            </div>
          ) : (
            <CatalogState
              failure={failure}
              onReload={reload}
              query={query}
              onClear={() => setQuery("")}
              notFound={{ title: "БЦ не найден", text: "Проверьте название, адрес или город" }}
              empty={{ title: "Нет доступных БЦ", text: "Выберите другой город." }}
            />
          )}
          <AuthLink href="/register/help" tone="link" className={found.length ? "mt-4" : "mt-2.5"}>
            Не нашли свой БЦ?
          </AuthLink>
        </>
      )}
    </AuthScreen>
  );
}
