import { fromUnixTime, isPast } from "date-fns";
import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import buildIndex from "./buildIndex.js";

const ScheduleRelationship =
  GtfsRealtimeBindings.transit_realtime.TripUpdate.StopTimeUpdate.ScheduleRelationship;
const TripScheduleRelationship =
  GtfsRealtimeBindings.transit_realtime.TripDescriptor.ScheduleRelationship;

export default function departuresFromGtfs(
  gtfsSchedule,
  gtfsTripUpdates,
  stopIds,
  routeIds,
  departureCount,
  showCancelledDepartures,
) {
  if (
    gtfsSchedule?.routes === undefined ||
    gtfsSchedule?.stops === undefined ||
    gtfsSchedule?.stopTimes === undefined ||
    gtfsSchedule?.trips === undefined ||
    gtfsTripUpdates === undefined
  ) {
    return;
  }

  const routesById = buildIndex(gtfsSchedule.routes, (route) => route.routeId);
  const stopsById = buildIndex(gtfsSchedule.stops, (stop) => stop.stopId);
  const tripsById = buildIndex(gtfsSchedule.trips, (trip) => trip.tripId);
  const lastStopTimesByTripId = buildIndex(
    gtfsSchedule.stopTimes,
    (stopTime) => stopTime.tripId,
    (prev, next) => Number(next.stopSequence) >= Number(prev.stopSequence),
  );

  const stops = [...new Set(stopIds)].map((stopId) => stopsById[stopId]).filter(Boolean);
  const updates = earliestStopTimeUpdates(
    gtfsTripUpdates.entity.map((entity) => entity.tripUpdate),
    tripsById,
    lastStopTimesByTripId,
    departureCount !== undefined,
    showCancelledDepartures && departureCount !== undefined,
  );

  return transformToReactData(stops, updates, routeIds, tripsById, routesById, departureCount);
}

function earliestStopTimeUpdates(
  tripUpdates,
  tripsById,
  lastStopTimesByTripId,
  includeAll,
  showCancelledDepartures,
) {
  const stopTimeUpdates = includeAll ? [] : {};
  for (const tripUpdate of tripUpdates) {
    const trip = tripsById[tripUpdate.trip.tripId];
    if (trip === undefined) continue;

    const cancelled = tripUpdate.trip.scheduleRelationship === TripScheduleRelationship.CANCELED;
    if (includeAll && cancelled && !showCancelledDepartures) continue;

    for (const stopTimeUpdate of tripUpdate.stopTimeUpdate ?? []) {
      const departure = makeDeparture(
        stopTimeUpdate,
        trip,
        lastStopTimesByTripId,
        showCancelledDepartures && cancelled,
      );
      if (departure === undefined) continue;

      if (includeAll) {
        stopTimeUpdates.push(departure);
      } else {
        stopTimeUpdates[departure.stopId] ??= {};
        stopTimeUpdates[departure.stopId][departure.routeId] ??= {};
        const previousDeparture =
          stopTimeUpdates[departure.stopId][departure.routeId][trip.tripHeadsign];
        if (previousDeparture === undefined || previousDeparture.time > departure.time) {
          stopTimeUpdates[departure.stopId][departure.routeId][trip.tripHeadsign] = departure;
        }
      }
    }
  }
  if (includeAll) return stopTimeUpdates;

  const departures = [];
  for (const byRoute of Object.values(stopTimeUpdates)) {
    for (const byHeadsign of Object.values(byRoute)) {
      for (const departure of Object.values(byHeadsign)) {
        departures.push(departure);
      }
    }
  }
  return departures;
}

function makeDeparture(stopTimeUpdate, trip, lastStopTimesByTripId, cancelled) {
  if (stopTimeUpdate.scheduleRelationship !== ScheduleRelationship.SCHEDULED) return;

  const stopId = stopTimeUpdate.stopId;
  const timeSeconds = stopTimeUpdate.departure?.time ?? stopTimeUpdate.arrival?.time;
  if (timeSeconds === undefined) return;
  const time = fromUnixTime(timeSeconds);
  if (isPast(time)) return;
  if (lastStopTimesByTripId[trip.tripId]?.stopId === stopId) return;

  return {
    stopId,
    tripId: trip.tripId,
    routeId: trip.routeId,
    time,
    cancelled,
  };
}

function transformToReactData(stops, updates, routeIds, tripsById, routesById, departureCount) {
  const departures = [];
  for (const stop of stops) {
    const stopDepartures = updates
      .filter((update) => update.stopId === stop.stopId)
      .map((update) => {
        const trip = tripsById[update.tripId];
        const route = routesById[update.routeId];
        if (trip === undefined || route === undefined) return null;
        if (routeIds && !routeIds.includes(route.routeId)) return null;

        return {
          id: `${update.routeId}-${trip.tripId}`,
          destination: trip.tripHeadsign,
          route: route.routeShortName,
          time: update.time,
          color: `#${route.routeColor}`,
          routeSortOrder: route.routeSortOrder,
          cancelled: update.cancelled,
        };
      })
      .filter(Boolean);

    departures.push({
      id: stop.stopId,
      name: stop.stopName,
      departures: orderDepartures(stopDepartures, departureCount),
    });
  }
  return departures;
}

function orderDepartures(departures, departureCount) {
  if (departureCount === undefined) {
    return departures.toSorted((departure1, departure2) => {
      if (departure1.routeSortOrder === departure2.routeSortOrder) {
        return departure1.destination.localeCompare(departure2.destination);
      }
      return departure1.routeSortOrder - departure2.routeSortOrder;
    });
  }

  return departures
    .toSorted((departure1, departure2) => departure1.time - departure2.time)
    .slice(0, departureCount);
}
