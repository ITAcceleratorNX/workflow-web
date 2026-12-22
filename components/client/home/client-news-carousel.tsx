"use client";

import { useRouter } from "next/navigation";
import { Newspaper, Sparkles } from "lucide-react";
import { NewsLoadError } from "@/components/news/news-load-error";
import { EmptyState } from "@/components/ui/empty-state";
import type { NewsDisplayItem } from "@/lib/news-api";
import type { NewsListState } from "@/lib/news-list";
import { cn } from "@/lib/utils";

type ClientNewsCarouselProps = {
  items: NewsDisplayItem[];
  state: NewsListState;
  onRetry: () => void;
  variant: "mobile" | "desktop";
};

const VARIANTS = {
  mobile: {
    limit: 5,
    skeletons: 2,
    row: "-mx-1 px-1",
    skeleton: "min-w-[85vw] max-w-[320px] h-[260px]",
    card: "min-w-[85vw] max-w-[320px]",
    image: "h-[180px]",
    caption: "pt-12",
    title: "text-base",
    text: "text-sm",
  },
  desktop: {
    limit: 8,
    skeletons: 3,
    row: "",
    skeleton: "w-[280px] h-[220px]",
    card: "w-[280px] hover:border-[#E85D2B]/40 transition-colors",
    image: "h-[160px]",
    caption: "pt-10",
    title: "text-sm",
    text: "text-xs",
  },
} as const;

const PANEL = "rounded-2xl border border-[#3A3A3C] bg-[#2C2C2E] py-7";

/** News on the client home (mobile and desktop): the carousel, its skeleton, the empty state or the error with a retry. */
export function ClientNewsCarousel({ items, state, onRetry, variant }: ClientNewsCarouselProps) {
  const router = useRouter();
  const view = VARIANTS[variant];

  if (state === "loading") {
    return (
      <div role="status" aria-label="Загружаем новости" className={cn("flex gap-4 overflow-x-auto pb-2", view.row)}>
        {Array.from({ length: view.skeletons }, (_, index) => (
          <div key={index} className={cn("shrink-0 rounded-2xl bg-[#2C2C2E] animate-pulse", view.skeleton)} />
        ))}
      </div>
    );
  }

  if (state === "error") return <NewsLoadError className={PANEL} onRetry={onRetry} />;

  if (state === "empty") {
    return (
      <EmptyState
        className={PANEL}
        icon={<Newspaper />}
        title="Новостей пока нет"
        description="Когда появятся новости, мы покажем их здесь"
      />
    );
  }

  return (
    <div className={cn("flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory", view.row)}>
      {items.slice(0, view.limit).map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => router.push(`/client/news/${item.id}`)}
          className={cn(
            "shrink-0 snap-start text-left rounded-2xl overflow-hidden bg-[#2C2C2E] border border-[#3A3A3C]",
            view.card,
          )}
        >
          <div className={cn("relative bg-[#1C1C1E]", view.image)}>
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Sparkles className="w-10 h-10 text-[#E85D2B]/60" />
              </div>
            )}
            <div className="absolute top-3 left-3">
              <span className="text-xs font-medium px-2 py-1 rounded-full bg-black/50 text-white">
                {item.tag}
              </span>
            </div>
            <div className={cn("absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4", view.caption)}>
              <p className={cn("text-white font-semibold leading-tight line-clamp-2", view.title)}>{item.title}</p>
              <p className={cn("text-white/80 mt-1 line-clamp-2", view.text)}>{item.desc}</p>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
