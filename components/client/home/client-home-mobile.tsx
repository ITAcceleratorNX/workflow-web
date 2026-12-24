"use client";

import Link from "next/link";
import { ArrowRight, Bell, Heart, Home } from "lucide-react";
import { ClientNewsCarousel } from "@/components/client/home/client-news-carousel";
import PullToRefresh from "@/components/pull-to-refresh";
import { NewSurveyCallout } from "@/components/surveys/new-survey-callout";
import { TasksSection } from "@/components/tasks/tasks-section";
import type { UseClientHomeResult } from "@/hooks/use-client-home";
import { useClientHomeNews } from "@/hooks/use-client-home-news";
import { useClientSurveys } from "@/hooks/use-client-surveys";
import { latestAvailableSurvey } from "@/lib/surveys/list";
import { NotificationBellBadge } from "@/components/notification/notification-bell-badge";
import { useAuthStore } from "@/stores/useAuthStore";

type ClientHomeMobileProps = UseClientHomeResult;

/** Mobile home — parity с workflow-mobile `(tabs)/index.tsx` (client). */
export function ClientHomeMobile({ handleRefresh }: ClientHomeMobileProps) {
  const { items, state, refreshNews } = useClientHomeNews();
  const token = useAuthStore((s) => s.token);
  const isGuest = useAuthStore((s) => s.isGuest);
  // «Новый опрос» — for a signed-in client: a guest has no surveys.
  const signedIn = Boolean(token) && !isGuest;
  const surveys = useClientSurveys({ enabled: signedIn });
  const newSurvey = latestAvailableSurvey(surveys.surveys);

  const onRefresh = async () => {
    await Promise.all([handleRefresh(), refreshNews(), signedIn ? surveys.reload() : undefined]);
  };

  return (
    <>
      <PullToRefresh onRefresh={onRefresh}>
        <div className="min-h-screen px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="mb-4">
            <div className="flex items-center justify-between gap-3 mb-2">
              <h1 className="text-2xl font-bold text-foreground">Обзор дня</h1>
              <Link
                href="/notifications"
                className="relative p-2 rounded-full hover:bg-muted/50 transition-colors"
                aria-label="Уведомления"
              >
                <Bell className="w-6 h-6 text-foreground" />
                <NotificationBellBadge />
              </Link>
            </div>
            <Link
              href="/client/news"
              className="inline-flex items-center gap-1 text-[#E85D2B] font-medium text-sm"
            >
              Все новости
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {newSurvey ? <NewSurveyCallout layout="card" survey={newSurvey} className="mb-3.5" /> : null}

          <ClientNewsCarousel items={items} state={state} onRetry={() => void refreshNews()} variant="mobile" />

          <section className="mt-6">
            <h2 className="text-xl font-bold text-foreground mb-4">Smart Control</h2>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/client/smart-home"
                className="rounded-2xl bg-card border border-border p-4 flex flex-col gap-3 active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-xl bg-[#E85D2B]/20 flex items-center justify-center">
                  <Home className="w-7 h-7 text-[#E85D2B]" />
                </div>
                <span className="text-sm font-medium text-foreground leading-snug">
                  Управление умным офисом
                </span>
              </Link>
              <Link
                href="/client/health"
                className="rounded-2xl bg-card border border-border p-4 flex flex-col gap-3 active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-xl bg-[#60A5FA]/20 flex items-center justify-center">
                  <Heart className="w-7 h-7 text-[#60A5FA]" />
                </div>
                <span className="text-sm font-medium text-foreground leading-snug">Health трекер</span>
              </Link>
            </div>
          </section>

          <TasksSection layout="embedded" />
        </div>
      </PullToRefresh>
    </>
  );
}
