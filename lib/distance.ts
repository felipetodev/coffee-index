import type { MapLocation } from "@/lib/types"

export type Coordinates = { lat: number; lng: number }

const EARTH_RADIUS_METERS = 6371000

/** Straight-line (haversine) distance. */
function metersBetween(a: Coordinates, b: Coordinates) {
  const radians = Math.PI / 180
  const dLat = (b.lat - a.lat) * radians
  const dLng = (b.lng - a.lng) * radians
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * radians) *
      Math.cos(b.lat * radians) *
      Math.sin(dLng / 2) ** 2

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h))
}

/** Distance to the closest location, or null when none has coordinates. */
export function nearestLocationMeters(
  origin: Coordinates,
  locations: MapLocation[]
): number | null {
  const distances = locations.flatMap(({ lat, lng }) =>
    lat == null || lng == null ? [] : [metersBetween(origin, { lat, lng })]
  )

  return distances.length > 0 ? Math.min(...distances) : null
}

/**
 * Walking estimate up to 2.5 km (30% detour over the straight line, 80 m/min);
 * plain kilometers beyond that.
 */
export function formatProximity(meters: number) {
  if (meters <= 2500) {
    return `≈ ${Math.max(1, Math.round((meters * 1.3) / 80))} min a pie`
  }

  const kilometers = meters / 1000

  return `A ${kilometers.toLocaleString("es-CL", {
    maximumFractionDigits: kilometers < 10 ? 1 : 0,
  })} km`
}
