import { fromUnixTime, isPast } from "date-fns";
import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import buildIndex from "./buildIndex.js";

const ScheduleRelationship =
  GtfsRealtimeBindings.transit_realtime.TripUpdate.StopTimeUpdate.ScheduleRelationship;

export default function departuresFromGtfs(
  gtfsSchedule,
  gtfsTripUpdates,
  stopIds,
  routeIds,
  departureCount,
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
  );

  return transformToReactData(stops, updates, routeIds, tripsById, routesById, departureCount);
}

function earliestStopTimeUpdates(tripUpdates, tripsById, lastStopTimesByTripId, includeAll) {
  const stopTimeUpdates = includeAll ? [] : {};
  for (const tripUpdate of tripUpdates) {
    const trip = tripsById[tripUpdate.trip.tripId];
    if (trip === undefined) continue;

    for (const stopTimeUpdate of tripUpdate.stopTimeUpdate) {
      if (stopTimeUpdate.scheduleRelationship !== ScheduleRelationship.SCHEDULED) continue;

      const headsign = trip.tripHeadsign;
      const stopId = stopTimeUpdate.stopId;
      const routeId = trip.routeId;
      const tripId = trip.tripId;
      const time = fromUnixTime((stopTimeUpdate.departure || stopTimeUpdate.arrival).time);

      if (isPast(time)) continue;
      if (lastStopTimesByTripId[tripId]?.stopId === stopId) continue;

      const departure = { stopId, tripId, routeId, time };
      if (includeAll) {
        stopTimeUpdates.push(departure);
      } else {
        stopTimeUpdates[stopId] ??= {};
        stopTimeUpdates[stopId][routeId] ??= {};
        const previousDeparture = stopTimeUpdates[stopId][routeId][headsign];
        if (previousDeparture === undefined || previousDeparture.time > time) {
          stopTimeUpdates[stopId][routeId][headsign] = departure;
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
