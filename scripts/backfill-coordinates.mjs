// Geocodes existing cafe_locations and events that have no coordinates yet.
//
// Usage:
//   node --env-file=.env.local scripts/backfill-coordinates.mjs          # dry run
//   node --env-file=.env.local scripts/backfill-coordinates.mjs --write  # save
//
// Uses Nominatim (1 request/second) with the same query variants as the app.
import { createClient } from "@supabase/supabase-js"

import {
  NOMINATIM_MIN_INTERVAL_MS,
  buildGeocodeQueries,
  searchNominatim,
} from "../lib/geocoding-core.mjs"

const write = process.argv.includes("--write")
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const nominatimOptions = {
  url: process.env.NOMINATIM_URL,
  userAgent: process.env.NOMINATIM_USER_AGENT,
}

if (!url || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false },
})

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function geocode(address, commune) {
  for (const query of buildGeocodeQueries(address, commune)) {
    const point = await searchNominatim(query, nominatimOptions)
    await sleep(NOMINATIM_MIN_INTERVAL_MS)

    if (point) {
      return { ...point, query }
    }
  }

  return null
}

async function backfill(table, rows, getQuery) {
  let found = 0

  for (const row of rows) {
    const [address, commune] = getQuery(row)
    const match = await geocode(address, commune)
    const label = `${table} ${row.id}: ${address}`

    if (!match) {
      console.log(`✗ ${label}`)
      continue
    }

    found += 1
    const point = { lat: match.lat, lng: match.lng }
    console.log(`✓ ${label} → ${point.lat}, ${point.lng} (${match.query})`)

    if (write) {
      const { error } = await supabase
        .from(table)
        .update(point)
        .eq("id", row.id)

      if (error) {
        console.error(`  update failed: ${error.message}`)
      }
    }
  }

  console.log(`${table}: ${found}/${rows.length} geocoded\n`)
}

const { data: locations, error: locationsError } = await supabase
  .from("cafe_locations")
  .select("id, address, commune")
  .or("lat.is.null,lng.is.null")

if (locationsError) {
  throw locationsError
}

const { data: events, error: eventsError } = await supabase
  .from("events")
  .select("id, address")
  .not("address", "is", null)
  .or("lat.is.null,lng.is.null")

if (eventsError) {
  throw eventsError
}

console.log(write ? "Writing coordinates.\n" : "Dry run (pass --write).\n")
await backfill("cafe_locations", locations, (row) => [row.address, row.commune])
await backfill("events", events, (row) => [row.address, null])
