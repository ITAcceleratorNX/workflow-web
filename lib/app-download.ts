export type MobilePlatform = "ios" | "android" | "other";

export function detectMobilePlatform(
  userAgent: string,
  platform = "",
  maxTouchPoints = 0,
): MobilePlatform {
  if (/android/i.test(userAgent)) return "android";
  if (/iPad|iPhone|iPod/i.test(userAgent)) return "ios";
  // iPadOS 13+ can identify itself as a Mac in Safari.
  if (/Mac/i.test(platform) && maxTouchPoints > 1) return "ios";
  return "other";
}

export const APP_STORE_URL =
  process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() ||
  "https://apps.apple.com/kz/app/workflow/id6759451937?l=ru";

export const GOOGLE_PLAY_URL =
  process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL?.trim() ||
  "https://play.google.com/store/apps/details?id=com.workflow.kz&pli=1";

/** Магазин для устройства; пусто — устройство не телефон и не планшет. */
export function storeUrl(platform: MobilePlatform): string {
  return { ios: APP_STORE_URL, android: GOOGLE_PLAY_URL, other: "" }[platform];
}
