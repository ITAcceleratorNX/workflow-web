import { bookingConfirmationUrl } from "@/lib/booking-qr";

/** Публичная страница подтверждения брони: её открывает камера телефона или гость по ссылке, без приложения и входа. */
export function getBookingConfirmationWebUrl(booking: { id: number; token: string }): string {
  const origin = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "");
  return bookingConfirmationUrl(origin, booking);
}
