"use client";

import { useNewsList } from "@/hooks/use-news-list";
import { getNewsMain } from "@/lib/news-api";

/** Новости на главной клиента. */
export function useClientHomeNews() {
  const { items, state, reload } = useNewsList(getNewsMain);
  return { items, state, refreshNews: reload };
}
