"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDemoNewsItems, type NewsDisplayItem, type NewsListResult } from "@/lib/news-api";
import { loadNews, newsListState } from "@/lib/news-list";
import { useAuthStore } from "@/stores/useAuthStore";

const demoNews = (): NewsListResult => ({ ok: true, data: getDemoNewsItems() });

/**
 * Лента новостей (`load` — getNewsMain или getNewsAll): новости, что показать на их месте и повтор загрузки.
 * Ответ прежней загрузки, которую сменила новая, не применяется.
 */
export function useNewsList(load: () => Promise<NewsListResult>) {
  const isGuest = useAuthStore((s) => s.isGuest);
  const [items, setItems] = useState<NewsDisplayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);
    const result = await loadNews(isGuest, { demo: demoNews, load });
    if (request !== latestRequest.current) return;
    if (result.ok) setItems(result.data);
    else setError(result.error);
    setLoading(false);
  }, [isGuest, load]);

  useEffect(() => {
    void reload();
    return () => {
      latestRequest.current += 1;
    };
  }, [reload]);

  return { items, setItems, state: newsListState({ count: items.length, loading, error }), reload };
}
