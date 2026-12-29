import { useMemo } from "react";

const DEFAULT_GTFS_SCHEDULE_URL = "https://gtfs-cache.admin.umass.edu/gtfs";
const DEFAULT_GTFS_REALTIME_TRIP_UPDATES_URL =
  "https://gtfs-cache.admin.umass.edu/gtfs-rt/trip-updates";
const DEFAULT_GTFS_REALTIME_ALERTS_URL = "https://gtfs-cache.admin.umass.edu/gtfs-rt/alerts";

export default function useConfig() {
  return useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    /* istanbul ignore next */
    return {
      gtfsScheduleUrl:
        searchParams.get("gtfsScheduleUrl") ||
        import.meta.env.VITE_GTFS_SCHEDULE_URL ||
        DEFAULT_GTFS_SCHEDULE_URL,
      gtfsRealtimeTripUpdatesUrl:
        searchParams.get("gtfsRealtimeTripUpdatesUrl") ||
        import.meta.env.VITE_GTFS_REALTIME_TRIP_UPDATES_URL ||
        DEFAULT_GTFS_REALTIME_TRIP_UPDATES_URL,
      gtfsRealtimeAlertsUrl:
        searchParams.get("gtfsRealtimeAlertsUrl") ||
        import.meta.env.VITE_GTFS_REALTIME_ALERTS_URL ||
        DEFAULT_GTFS_REALTIME_ALERTS_URL,
      stopIds: parseArray(searchParams.get("stopIds") || import.meta.env.VITE_STOP_IDS),
      routeIds: parseArray(searchParams.get("routeIds") || import.meta.env.VITE_ROUTE_IDS),
      departureCount: parsePositiveInteger(
        searchParams.get("departureCount") || import.meta.env.VITE_DEPARTURE_COUNT,
      ),
      showCancelledDepartures:
        (searchParams.get("showCancelledDepartures") ||
          import.meta.env.VITE_SHOW_CANCELLED_DEPARTURES) === "true",
      migrateWarning: searchParams.get("migrateWarning"),
    };
  }, []);
}

function parseArray(arg) {
  return arg?.split(",")?.filter((item) => !!item);
}

function parsePositiveInteger(arg) {
  const parsed = Number(arg);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}
