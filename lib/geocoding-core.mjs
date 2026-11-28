// Pure geocoding helpers shared by lib/geocoding.ts (Next.js server) and
// scripts/backfill-coordinates.mjs (Node). Keep this file free of Next.js
// imports, path aliases, and secrets.

export const NOMINATIM_DEFAULT_URL =
  "https://nominatim.openstreetmap.org/search"
export const NOMINATIM_DEFAULT_USER_AGENT =
  "TheCoffeeIndex/1.0 (server geocoder)"
// Nominatim's public usage policy allows at most 1 request per second.
export const NOMINATIM_MIN_INTERVAL_MS = 1100

// Unit/floor details that geocoders don't index ("Local 08", "Of. 311"...).
const UNIT_PATTERN =
  /\b(?:local|loc\.?|of\.?|oficina|depto\.?|dpto\.?|departamento|nivel|piso|stand|m[oó]dulo)\s*#?\s*-?\w*\d[\w-]*/giu
// Emoji and pictographs ("📍").
const SYMBOL_PATTERN = /[\p{Extended_Pictographic}️]/gu
// Chilean 7-digit postal codes.
const POSTAL_CODE_PATTERN = /\b\d{7}\b/g

function tidy(value) {
  return value
    .replace(/#/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/(?:,\s*)+/g, ", ")
    .replace(/^[\s,.]+|[\s,.]+$/g, "")
}

/**
 * Builds query variants from most to least specific. The first one keeps the
 * address as written; later ones drop unit details, landmark text and the
 * commune, which often trip up OpenStreetMap search for Chilean addresses.
 *
 * @param {string} address
 * @param {string | null | undefined} commune
 * @returns {string[]}
 */
export function buildGeocodeQueries(address, commune) {
  const raw = tidy(address)

  if (!raw) {
    return []
  }

  const area = commune?.trim()
  const cleaned = tidy(
    raw
      .replace(SYMBOL_PATTERN, " ")
      .replace(POSTAL_CODE_PATTERN, " ")
      .replace(UNIT_PATTERN, " ")
  )
  const segments = cleaned.split(", ").filter(Boolean)
  const streetIndex = segments.findIndex((segment) => /\d/.test(segment))
  const street = streetIndex >= 0 ? segments[streetIndex] : null
  // Place name written after the street, e.g. "Chacabuco 1159, Concepción".
  const trailing = streetIndex >= 0 ? segments.slice(streetIndex + 1) : []

  const withArea = (value, place) =>
    [value, place, "Chile"].filter(Boolean).join(", ")

  const candidates = [
    withArea(raw, area),
    withArea(cleaned, area),
    street && withArea(street, area),
    street && trailing.length > 0 && withArea(street, trailing.join(", ")),
    withArea(cleaned, null),
    // A bare "street + number" search across all of Chile can land in the
    // wrong city, so only use it when the address names no place at all.
    street && !area && trailing.length === 0 && withArea(street, null),
  ]

  return [...new Set(candidates.filter(Boolean))]
}

/**
 * Runs one Nominatim search restricted to Chile.
 *
 * @param {string} query
 * @param {{ url?: string, userAgent?: string, signal?: AbortSignal }} [options]
 * @returns {Promise<{ lat: number, lng: number } | null>}
 */
export async function searchNominatim(query, options = {}) {
  const url = new URL(options.url || NOMINATIM_DEFAULT_URL)
  url.searchParams.set("q", query)
  url.searchParams.set("format", "jsonv2")
  url.searchParams.set("limit", "1")
  url.searchParams.set("countrycodes", "cl")
  url.searchParams.set("accept-language", "es")

  const response = await fetch(url, {
    headers: {
      "User-Agent": options.userAgent || NOMINATIM_DEFAULT_USER_AGENT,
    },
    signal: options.signal,
    cache: "no-store",
  })

  if (!response.ok) {
    return null
  }

  /** @type {Array<{ lat?: string, lon?: string }>} */
  const results = await response.json()
  const lat = Number(results[0]?.lat)
  const lng = Number(results[0]?.lon)

  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}
