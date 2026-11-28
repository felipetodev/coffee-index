import "server-only"

import {
  NOMINATIM_MIN_INTERVAL_MS,
  buildGeocodeQueries,
  searchNominatim,
} from "@/lib/geocoding-core.mjs"

export type GeoPoint = {
  lat: number
  lng: number
}

const REQUEST_TIMEOUT_MS = 6000

let queue: Promise<unknown> = Promise.resolve()
let lastRequestAt = 0

// Serializes geocoder calls in this server instance to respect Nominatim's
// 1 request/second limit.
function schedule<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt + NOMINATIM_MIN_INTERVAL_MS - Date.now()

    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait))
    }

    lastRequestAt = Date.now()
    return task()
  })

  queue = run.catch(() => undefined)
  return run
}

/**
 * Resolves a Chilean address to coordinates, retrying with cleaned-up query
 * variants. Returns null when nothing matches or the geocoder fails, so
 * callers can still save data.
 */
export async function geocodeAddress(
  address: string,
  commune?: string | null
): Promise<GeoPoint | null> {
  for (const query of buildGeocodeQueries(address, commune)) {
    try {
      const point = await schedule(() =>
        searchNominatim(query, {
          url: process.env.NOMINATIM_URL,
          userAgent: process.env.NOMINATIM_USER_AGENT,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        })
      )

      if (point) {
        return point
      }
    } catch (error) {
      console.error("geocodeAddress failed", { query, error })
      return null
    }
  }

  return null
}

/**
 * Geocodes addresses in order, reusing known coordinates for addresses that
 * did not change so edits don't re-query the geocoder.
 */
export async function geocodeAddresses(
  addresses: string[],
  commune: string | null | undefined,
  known: Map<string, GeoPoint> = new Map()
): Promise<Array<GeoPoint | null>> {
  const points: Array<GeoPoint | null> = []

  for (const address of addresses) {
    points.push(known.get(address) ?? (await geocodeAddress(address, commune)))
  }

  return points
}
