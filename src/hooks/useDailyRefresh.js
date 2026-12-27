import { useEffect } from "react";

const REFRESH_START_HOUR = 2;
const REFRESH_WINDOW_SECONDS = 2 * 60 * 60;

export default function useDailyRefresh(enabled) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const timeout = scheduleDailyRefresh(window.location.reload.bind(window.location));
    return () => clearTimeout(timeout);
  }, [enabled]);
}

export function scheduleDailyRefresh(reload, now = new Date(), random = Math.random) {
  const nextRefresh = new Date(now);
  const randomSeconds = Math.floor(random() * REFRESH_WINDOW_SECONDS);
  nextRefresh.setHours(
    REFRESH_START_HOUR + Math.floor(randomSeconds / 60 / 60),
    Math.floor((randomSeconds % (60 * 60)) / 60),
    randomSeconds % 60,
    0,
  );
  if (nextRefresh <= now) {
    nextRefresh.setDate(nextRefresh.getDate() + 1);
  }

  return setTimeout(reload, nextRefresh - now);
}
