import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { cafePlans } from "@/lib/cafe-plans"
import { isVerifiedCafe } from "@/lib/cafe-order"
import {
  matchesFilters,
  matchesName,
  toSearchEntry,
  type CafeFilters,
} from "@/lib/cafe-search"
import { nearestLocationMeters, type Coordinates } from "@/lib/distance"
import type { CafeViewModel } from "@/lib/types"

const emptyFilters: CafeFilters = { query: "", plans: [], zones: [] }

/**
 * Search, filters and proximity for the public catalog. `onChange` runs every
 * time the visitor changes what the results show.
 */
export function useCafeCatalog(cafes: CafeViewModel[], onChange: () => void) {
  const searchParams = useSearchParams()
  const [filters, setFilters] = useState<CafeFilters>(() => ({
    query: searchParams.get("q") ?? "",
    plans: cafePlans
      .map((plan) => plan.id)
      .filter((id) => searchParams.getAll("plan").includes(id)),
    zones: searchParams.getAll("zona"),
  }))
  const [origin, setOrigin] = useState<Coordinates | null>(null)
  const [isLocating, setIsLocating] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  // Every server render reshuffles, and saving a favorite triggers one. Keep the
  // first order so cards do not jump while the visitor is browsing.
  const [initialOrder] = useState(
    () => new Map(cafes.map((cafe, index) => [cafe.slug, index]))
  )
  const entries = useMemo(() => cafes.map(toSearchEntry), [cafes])

  // Filters live in the URL so they survive "back" and can be shared. The
  // visitor's location is left out on purpose.
  useEffect(() => {
    const url = new URL(window.location.href)
    for (const key of ["q", "plan", "zona"]) url.searchParams.delete(key)
    if (filters.query.trim()) url.searchParams.set("q", filters.query.trim())
    for (const plan of filters.plans) url.searchParams.append("plan", plan)
    for (const zone of filters.zones) url.searchParams.append("zona", zone)
    if (url.href !== window.location.href) {
      window.history.replaceState(null, "", url)
    }
  }, [filters])

  const results = useMemo(
    () =>
      entries
        .filter((entry) => matchesFilters(entry, filters))
        .map((entry) => ({
          cafe: entry.cafe,
          distance:
            origin && nearestLocationMeters(origin, entry.cafe.locations),
          isNameMatch: matchesName(entry, filters.query),
          position: initialOrder.get(entry.cafe.slug) ?? initialOrder.size,
        }))
        .sort(
          (a, b) =>
            Number(b.isNameMatch) - Number(a.isNameMatch) ||
            Number(isVerifiedCafe(b.cafe)) - Number(isVerifiedCafe(a.cafe)) ||
            (a.distance ?? Number.MAX_SAFE_INTEGER) -
              (b.distance ?? Number.MAX_SAFE_INTEGER) ||
            a.position - b.position
        ),
    [entries, filters, initialOrder, origin]
  )

  /** Communes with the most cafes first. */
  const zones = useMemo(() => {
    const totals = new Map<string, number>()
    for (const { zone } of entries) {
      totals.set(zone, (totals.get(zone) ?? 0) + 1)
    }
    return [...totals]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
      .map(([zone]) => zone)
  }, [entries])

  function handleChange() {
    setHasInteracted(true)
    onChange()
  }

  /** Sorts by distance; replaces the chosen commune once located. */
  function locate() {
    if (!navigator.geolocation) {
      toast.error("Tu navegador no permite compartir la ubicación.")
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({ lat: coords.latitude, lng: coords.longitude })
        setIsLocating(false)
        setFilters((current) => ({ ...current, zones: [] }))
        handleChange()
      },
      () => {
        toast.error(
          "No pudimos obtener tu ubicación. Revisa el permiso o elige una comuna."
        )
        setIsLocating(false)
      },
      { maximumAge: 5 * 60 * 1000, timeout: 10_000 }
    )
  }

  return {
    filters,
    results,
    zones,
    hasInteracted,
    isLocating,
    isNearby: origin !== null,
    isFiltered:
      filters.query.trim() !== "" ||
      filters.plans.length > 0 ||
      filters.zones.length > 0,
    update: (changes: Partial<CafeFilters>) => {
      setFilters((current) => ({ ...current, ...changes }))
      handleChange()
    },
    clear: () => {
      setFilters(emptyFilters)
      setOrigin(null)
      handleChange()
    },
    /** How many cafes would remain after applying these changes. */
    count: (changes: Partial<CafeFilters>) =>
      entries.filter((entry) =>
        matchesFilters(entry, { ...filters, ...changes })
      ).length,
    locate,
    /** `null` means everywhere. */
    chooseZone: (zone: string | null) => {
      setOrigin(null)
      setFilters((current) => ({ ...current, zones: zone ? [zone] : [] }))
      handleChange()
    },
  }
}

export type CafeCatalogState = ReturnType<typeof useCafeCatalog>
