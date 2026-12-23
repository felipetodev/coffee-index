import { getGooglePlaceId } from "@/lib/google-places"

/**
 * Google misreads addresses the way owners write them: "Stgo" can land in
 * another part of the city, and a street without a city may find nothing. With
 * "local 2" it can even open directions from a street called "Dos".
 */
function googleMapsQuery(address: string, commune?: string) {
  const street = address
    .replace(/\bstgo\b\.?/gi, "Santiago")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[\s,]+(?:local|loc|oficina|of|piso|nivel)\b\.?\s*[#-]?\d+/gi, "")
    .replace(/#(?=\d)/g, "")
    .replace(/[\s,]+$/, "")
  // The commune is the cafe's, not the branch's, so it only fills the gap.
  const hasPlace = /,\s*\p{L}/u.test(street)
  return [street, hasPlace ? null : commune, "Chile"].filter(Boolean).join(", ")
}

/** Directions to the cafe itself, starting wherever the visitor is. */
export function googleMapsDirectionsUrl(
  name: string,
  address: string,
  commune?: string
) {
  const params = new URLSearchParams({
    api: "1",
    destination: `${name}, ${googleMapsQuery(address, commune)}`,
  })
  const placeId = getGooglePlaceId(name, address)
  if (placeId) params.set("destination_place_id", placeId)
  return `https://www.google.com/maps/dir/?${params}`
}

/**
 * The same frame Google Maps offers under "Share", which needs no API key or
 * billing. This short form isn't documented: if it ever stops working, the
 * "Cómo llegar" links still do.
 *
 * Without a place ID it searches the address alone: with the name, Google can
 * answer with several places or with another shop.
 */
export function googleMapsEmbedUrl(
  name: string,
  address: string,
  commune?: string
) {
  const params = new URLSearchParams({ output: "embed", hl: "es-419", z: "17" })
  const placeId = getGooglePlaceId(name, address)
  if (placeId) params.set("cid", placeIdToCid(placeId))
  else params.set("q", googleMapsQuery(address, commune))
  return `https://www.google.com/maps?${params}`
}

/** The frame only takes the older numeric ID: the last 8 bytes, reversed. */
function placeIdToCid(placeId: string) {
  const bytes = atob(placeId.replace(/-/g, "+").replace(/_/g, "/"))
  const hex = Array.from(bytes.slice(-8), (byte) =>
    byte.charCodeAt(0).toString(16).padStart(2, "0")
  )
  return BigInt(`0x${hex.reverse().join("")}`).toString()
}
