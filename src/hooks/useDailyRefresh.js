import { useEffect } from "react";

const REFRESH_START_HOUR = 2;
const REFRESH_WINDOW_SECONDS = 2 * 60 * 60;

export default function useDailyRefresh(enabled) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    // oxlint-disable-next-line no-console
    const reportFailure = console.error.bind(
      console,
      "Scheduled refresh failed; keeping the current board running.",
    );
    const refresh = refreshPage.bind(
      null,
      window.fetch.bind(window),
      window.location.replace.bind(window.location),
      window.location.href,
      reportFailure,
    );
    const timeout = scheduleDailyRefresh(refresh);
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

export async function refreshPage(fetchPage, navigate, currentUrl, reportFailure) {
  const refreshUrl = new URL(currentUrl);
  refreshUrl.searchParams.set("_refresh", Date.now().toString());

  try {
    const response = await fetchPage(refreshUrl.href, { cache: "reload" });
    if (!response.ok) {
      throw new Error(`Page check returned HTTP ${response.status}.`);
    }

    const html = await response.text();
    if (!html.includes('id="root"')) {
      throw new Error("Page check did not return the departure board app.");
    }

    navigate(refreshUrl.href);
    return true;
  } catch (error) {
    reportFailure(error);
    return false;
  }
}
