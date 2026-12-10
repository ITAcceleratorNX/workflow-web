"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, CheckCircle2, Download, Smartphone } from "lucide-react";
import {
  APP_STORE_URL,
  detectMobilePlatform,
  GOOGLE_PLAY_URL,
  type MobilePlatform,
} from "@/lib/app-download";

const REDIRECT_DELAY_MS = 900;

const platformCopy: Record<MobilePlatform, { title: string; text: string }> = {
  ios: {
    title: "Открываем App Store",
    text: "Мы определили iPhone или iPad и перенаправляем вас на страницу приложения.",
  },
  android: {
    title: "Открываем Google Play",
    text: "Мы определили Android-устройство и перенаправляем вас на страницу приложения.",
  },
  other: {
    title: "Скачайте Workflow",
    text: "Выберите магазин приложений для вашего устройства.",
  },
};

function StoreButton({
  href,
  store,
  label,
  primary = false,
}: {
  href: string;
  store: string;
  label: string;
  primary?: boolean;
}) {
  const unavailable = !href;

  return (
    <a
      href={unavailable ? undefined : href}
      aria-disabled={unavailable}
      onClick={unavailable ? (event) => event.preventDefault() : undefined}
      className={`group flex min-h-16 w-full items-center gap-4 rounded-2xl border px-5 py-3 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F35713] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111] ${
        primary
          ? "border-[#F35713] bg-[#F35713] text-white hover:bg-[#dc4b0c]"
          : "border-white/10 bg-white/[0.06] text-white hover:border-white/20 hover:bg-white/[0.1]"
      } ${unavailable ? "cursor-not-allowed opacity-50" : "cursor-pointer active:scale-[0.99]"}`}
    >
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${primary ? "bg-black/15" : "bg-white/10"}`}>
        <Download className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-xs ${primary ? "text-white/75" : "text-white/55"}`}>Скачать в</span>
        <span className="block text-base font-semibold">{store}</span>
        {unavailable && <span className="block text-xs text-white/60">Ссылка скоро появится</span>}
      </span>
      {!unavailable && <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" aria-hidden />}
      <span className="sr-only">{label}</span>
    </a>
  );
}

export function AppDownloadRedirect() {
  const [platform, setPlatform] = useState<MobilePlatform>("other");
  const [redirecting, setRedirecting] = useState(false);

  const destination = useMemo(() => {
    if (platform === "ios") return APP_STORE_URL;
    if (platform === "android") return GOOGLE_PLAY_URL;
    return "";
  }, [platform]);

  useEffect(() => {
    const detected = detectMobilePlatform(
      window.navigator.userAgent,
      window.navigator.platform,
      window.navigator.maxTouchPoints,
    );
    setPlatform(detected);

    const url = detected === "ios" ? APP_STORE_URL : detected === "android" ? GOOGLE_PLAY_URL : "";
    if (!url) return;

    setRedirecting(true);
    const timer = window.setTimeout(() => window.location.assign(url), REDIRECT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const copy = platformCopy[platform];
  const showBothStores = platform === "other" || !destination;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070707] px-5 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))] text-white">
      <div className="pointer-events-none absolute left-1/2 top-[-180px] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#F35713]/20 blur-[110px]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-56px)] w-full max-w-md flex-col">
        <header className="flex items-center gap-3" aria-label="Workflow">
          <Image src="/app-icon.png" alt="" width={44} height={44} className="rounded-xl bg-white" priority />
          <span className="text-lg font-semibold tracking-tight">Workflow</span>
        </header>

        <section className="my-auto py-14 text-center" aria-live="polite" aria-busy={redirecting}>
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-[28px] border border-white/10 bg-white/[0.06] shadow-2xl shadow-black/40">
            {redirecting ? (
              <span className="relative grid h-12 w-12 place-items-center">
                <span className="absolute inset-0 animate-spin rounded-full border-2 border-white/15 border-t-[#F35713] motion-reduce:animate-none" />
                <Smartphone className="h-5 w-5 text-white" aria-hidden />
              </span>
            ) : (
              <CheckCircle2 className="h-10 w-10 text-[#F35713]" aria-hidden />
            )}
          </div>

          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-[#F35713]">Мобильное приложение</p>
          <h1 className="mt-3 text-balance text-[32px] font-semibold leading-[1.15] tracking-[-0.03em]">{copy.title}</h1>
          <p className="mx-auto mt-4 max-w-sm text-base leading-6 text-white/60">{copy.text}</p>

          <div className="mt-9 space-y-3">
            {(showBothStores || platform === "ios") && (
              <StoreButton href={APP_STORE_URL} store="App Store" label="Скачать Workflow в App Store" primary={platform === "ios"} />
            )}
            {(showBothStores || platform === "android") && (
              <StoreButton href={GOOGLE_PLAY_URL} store="Google Play" label="Скачать Workflow в Google Play" primary={platform === "android"} />
            )}
          </div>

          {redirecting && (
            <p className="mt-5 text-sm text-white/45">Если магазин не открылся, нажмите кнопку выше.</p>
          )}
        </section>

        <footer className="text-center text-xs leading-5 text-white/35">
          Один QR-код для iOS и Android<br />© TMK Techno Horizon
        </footer>
      </div>
    </main>
  );
}
