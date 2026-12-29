import { Search, WifiOff } from "lucide-react";

import { AuthButton } from "@/components/auth/auth-button";
import { AuthResult } from "@/components/auth/auth-result";
import type { RequestFailure } from "@/lib/api-errors";
import { loadListProblem } from "@/lib/client-registration/problems";

interface Message {
  title: string;
  text: string;
}

interface CatalogStateProps {
  /** Список не загрузился. */
  failure: RequestFailure | null;
  onReload: () => void;
  query: string;
  onClear: () => void;
  /** По запросу ничего нет. */
  notFound: Message;
  /** Выбирать не из чего и без запроса. */
  empty: Message;
}

/** Вместо списка городов или БЦ: не загрузился, ничего не нашлось, пусто. */
export function CatalogState({ failure, onReload, query, onClear, notFound, empty }: CatalogStateProps) {
  return (
    <div className="mt-[39px]">
      {failure ? (
        <>
          <AuthResult look="list" icon={WifiOff} title="Не удалось загрузить список" text={loadListProblem(failure)} />
          <AuthButton onClick={onReload} className="mt-4">
            Повторить
          </AuthButton>
        </>
      ) : (
        <>
          <AuthResult look="list" icon={Search} {...(query ? notFound : empty)} />
          {query ? (
            <AuthButton onClick={onClear} className="mt-4">
              Очистить поиск
            </AuthButton>
          ) : null}
        </>
      )}
    </div>
  );
}
