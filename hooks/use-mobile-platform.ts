import { useSyncExternalStore } from "react";

import { detectMobilePlatform, type MobilePlatform } from "@/lib/app-download";

const subscribe = () => () => {};
const current = () => detectMobilePlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
const onServer = (): MobilePlatform => "other";

/** На чём открыли страницу. Сервер этого не знает и отдаёт её как для компьютера. */
export function useMobilePlatform(): MobilePlatform {
  return useSyncExternalStore(subscribe, current, onServer);
}
