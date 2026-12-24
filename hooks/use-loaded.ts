"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RequestFailure } from "@/lib/api-errors";
import type { ApiResponse } from "@/lib/api-transport";

interface Loaded<T> {
  data: T | null;
  /** Последняя загрузка не удалась; `data` — от прежней, если она была. */
  failure: RequestFailure | null;
  loading: boolean;
}

/**
 * Данные экрана из одного запроса. `load` — useCallback: другой `load` — другие данные, прежние сразу исчезают, а
 * опоздавший ответ на прежний запрос отбрасывается. С `keep` прежние остаются до новых: так не мигает список под поиском.
 * `reload` оставляет данные на экране до новых и завершается вместе с загрузкой, `replace` ставит те, что вернуло действие.
 */
export function useLoaded<T>(load: (signal: AbortSignal) => Promise<ApiResponse<T>>, { keep = false } = {}) {
  const [state, setState] = useState<Loaded<T>>({ data: null, failure: null, loading: true });
  const request = useRef<AbortController | null>(null);

  const start = useCallback(
    async (keepData: boolean) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setState(({ data }) => ({ data: keepData ? data : null, failure: null, loading: true }));
      const result = await load(controller.signal);
      if (controller.signal.aborted) return;
      setState(({ data }) =>
        result.ok ? { data: result.data, failure: null, loading: false } : { data, failure: result, loading: false },
      );
    },
    [load],
  );

  useEffect(() => {
    void start(keep);
    return () => request.current?.abort();
  }, [start, keep]);

  const reload = useCallback(() => start(true), [start]);
  const replace = useCallback((data: T) => {
    request.current?.abort();
    setState({ data, failure: null, loading: false });
  }, []);
  return { ...state, reload, replace };
}
