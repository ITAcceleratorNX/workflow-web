"use client";

import { useRouter } from "next/navigation";
import { ChevronRight, Loader2 } from "lucide-react";
import { ClientNewsSearch } from "@/components/client/news/client-news-search";
import type { NewsSurveysTab } from "@/components/client/news/client-news-view";
import { NewsSectionTabs } from "@/components/news/news-section-tabs";
import { SurveyList } from "@/components/surveys/survey-list";
import { NewsListItem } from "@/components/news/news-list-item";
import { NewsLoadError } from "@/components/news/news-load-error";
import { NewsReactionsRow } from "@/components/news/news-reactions-row";
import { ScreenHeader } from "@/components/ui/screen-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatNewsDisplayDate,
  NEWS_DATE_FILTER_OPTIONS,
  type NewsDateFilter,
} from "@/constants/news-filters";
import type { UseClientNewsPageResult } from "@/hooks/use-client-news-page";
import { emptyReactionCounts } from "@/lib/news-reactions";
import { useAuthStore } from "@/stores/useAuthStore";

type ClientNewsMobileViewProps = UseClientNewsPageResult & { surveysTab: NewsSurveysTab | null };

/** The «Новости» tab: search, date filter and the feed. */
function NewsFeed({
  searchQuery,
  setSearchQuery,
  filterDate,
  setFilterDate,
  filteredItems,
  listState,
  reload,
  patchNewsEngagement,
}: UseClientNewsPageResult) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const isGuest = useAuthStore((s) => s.isGuest);
  const canReact = Boolean(token) && !isGuest;

  return (
    <>
      <ClientNewsSearch value={searchQuery} onChange={setSearchQuery} className="mx-4 mt-3 mb-2" />

      <div className="px-4 pb-3 border-b border-[#3A3A3C]/60">
        <div className="flex items-center gap-3 mt-2">
          <span className="text-sm text-[#8E8E93] min-w-[50px]">Дата</span>
          <Select value={filterDate} onValueChange={(v) => setFilterDate(v as NewsDateFilter)}>
            <SelectTrigger className="flex-1 h-10 bg-[#2C2C2E] border-[#3A3A3C] text-white">
              <SelectValue placeholder="Все даты" />
            </SelectTrigger>
            <SelectContent>
              {NEWS_DATE_FILTER_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {listState === "loading" ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-[#F35713]" />
          <p className="text-base text-[#8E8E93]">Загрузка...</p>
        </div>
      ) : listState === "error" ? (
        <NewsLoadError className="py-12" onRetry={() => void reload()} />
      ) : filteredItems.length === 0 ? (
        <div className="py-12 text-center text-base text-[#8E8E93]">Нет новостей</div>
      ) : (
        <div className="px-4 pt-4 pb-6 space-y-3">
          {filteredItems.map((item) => (
            <NewsListItem
              key={item.id}
              title={item.title}
              tag={item.tag}
              dateLabel={item.date ? formatNewsDisplayDate(item.date) : null}
              description={item.desc}
              imageUrl={item.image}
              onPress={() => router.push(`/client/news/${item.id}`)}
              rightSlot={<ChevronRight className="h-6 w-6 text-[#8E8E93]" />}
              footerSlot={
                <NewsReactionsRow
                  newsId={Number(item.id)}
                  reactionCounts={item.reaction_counts ?? emptyReactionCounts()}
                  myReaction={item.my_reaction ?? null}
                  canInteract={canReact}
                  compact
                  centered
                  onUpdated={(patch) => patchNewsEngagement(item.id, patch)}
                />
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

/** Mobile client news list — parity с workflow-mobile app/client/news.tsx; вкладка «Опросы» — по макету. */
export function ClientNewsMobileView({ surveysTab, ...news }: ClientNewsMobileViewProps) {
  return (
    <div className="min-h-screen bg-background">
      <ScreenHeader title="Все новости" />

      {surveysTab ? (
        <div className="px-4 pb-1">
          <NewsSectionTabs
            layout="mobile"
            value={surveysTab.section}
            onChange={surveysTab.onSectionChange}
            hasAvailableSurveys={surveysTab.surveys.hasAvailable}
          />
        </div>
      ) : null}

      {surveysTab?.section === "surveys" ? (
        <div className="px-4 pt-3.5 pb-6">
          <SurveyList layout="mobile" {...surveysTab.surveys} />
        </div>
      ) : (
        <NewsFeed {...news} />
      )}
    </div>
  );
}
