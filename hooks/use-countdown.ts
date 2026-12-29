import { useSyncExternalStore } from "react";

const everySecond = (tick: () => void) => {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
};

/** Сколько секунд осталось до момента `time` (мс). Считает по часам, поэтому не отстаёт, пока вкладка в фоне. */
export function useCountdown(time: number): number {
  return useSyncExternalStore(
    everySecond,
    () => Math.max(0, Math.ceil((time - Date.now()) / 1000)),
    () => 0,
  );
}
