import alertsFromGtfs from "./utils/alertsFromGtfs.js";
import DepartureBoard from "./components/DepartureBoard.jsx";
import departuresFromGtfs from "./utils/departuresFromGtfs.js";
import useConfig from "./hooks/useConfig.js";
import { useGtfsRealtime, useGtfsSchedule } from "gtfs-react-hooks";

export default function App() {
  const {
    gtfsScheduleUrl,
    gtfsRealtimeTripUpdatesUrl,
    gtfsRealtimeAlertsUrl,
    stopIds,
    routeIds,
    migrateWarning,
  } = useConfig();

  const { data: gtfsSchedule } = useGtfsSchedule(gtfsScheduleUrl, 24 * 60 * 60 * 1000);
  const { data: gtfsTripUpdates } = useGtfsRealtime(gtfsRealtimeTripUpdatesUrl, 30 * 1000);
  const { data: gtfsAlerts } = useGtfsRealtime(gtfsRealtimeAlertsUrl, 30 * 1000);

  const stops = departuresFromGtfs(gtfsSchedule, gtfsTripUpdates, stopIds, routeIds);
  const alerts = alertsFromGtfs(gtfsSchedule, gtfsAlerts, stopIds, routeIds);

  return stops === undefined || alerts === undefined ? null : (
    <DepartureBoard migrateWarning={migrateWarning} stops={stops} alerts={alerts} />
  );
}
