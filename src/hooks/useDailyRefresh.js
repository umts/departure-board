import { useEffect } from "react";

export default function useDailyRefresh(enabled) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const timeout = scheduleDailyRefresh(window.location.reload.bind(window.location));
    return () => clearTimeout(timeout);
  }, [enabled]);
}

export function scheduleDailyRefresh(reload, now = new Date()) {
  const nextRefresh = new Date(now);
  nextRefresh.setHours(4, 0, 0, 0);
  if (nextRefresh <= now) {
    nextRefresh.setDate(nextRefresh.getDate() + 1);
  }

  return setTimeout(reload, nextRefresh - now);
}
