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
export function useCafeCatalog(
  cafes: CafeViewModel[],
  favoriteCafeIds: string[],
  onChange: () => void
) {
  const searchParams = useSearchParams()
  const [filters, setFilters] = useState<CafeFilters>(() => ({
    query: searchParams.get("q") ?? "",
    plans: cafePlans
      .map((plan) => plan.id)
      .filter((id) => searchParams.getAll("plan").includes(id)),
    zones: searchParams.getAll("zona"),
  }))
  const [isFavoritesOnly, setIsFavoritesOnly] = useState(
    () => searchParams.get("favoritos") === "1"
  )
  const [origin, setOrigin] = useState<Coordinates | null>(null)
  const [isLocating, setIsLocating] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  // Every server render reshuffles, and saving a favorite triggers one. Keep the
  // first order so cards do not jump while the visitor is browsing.
  const [initialOrder] = useState(
    () => new Map(cafes.map((cafe, index) => [cafe.slug, index]))
  )
  const allEntries = useMemo(() => cafes.map(toSearchEntry), [cafes])
  const favorites = useMemo(() => {
    const ids = new Set(favoriteCafeIds)
    return cafes
      .filter((cafe) => cafe.id && ids.has(cafe.id))
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
  }, [cafes, favoriteCafeIds])
  /** What the visitor is browsing: everything, or only their favorites. */
  const entries = useMemo(() => {
    if (!isFavoritesOnly) return allEntries
    const slugs = new Set(favorites.map((cafe) => cafe.slug))
    return allEntries.filter((entry) => slugs.has(entry.cafe.slug))
  }, [allEntries, favorites, isFavoritesOnly])

  // Nothing left to show: a guest opened a shared link, or removed the last one.
  if (isFavoritesOnly && favorites.length === 0) setIsFavoritesOnly(false)

  // Filters live in the URL so they survive "back" and can be shared. The
  // visitor's location is left out on purpose.
  useEffect(() => {
    const url = new URL(window.location.href)
    for (const key of ["q", "plan", "zona", "favoritos"]) {
      url.searchParams.delete(key)
    }
    if (filters.query.trim()) url.searchParams.set("q", filters.query.trim())
    for (const plan of filters.plans) url.searchParams.append("plan", plan)
    for (const zone of filters.zones) url.searchParams.append("zona", zone)
    if (isFavoritesOnly) url.searchParams.set("favoritos", "1")
    if (url.href !== window.location.href) {
      window.history.replaceState(null, "", url)
    }
  }, [filters, isFavoritesOnly])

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
    for (const { zone } of allEntries) {
      totals.set(zone, (totals.get(zone) ?? 0) + 1)
    }
    return [...totals]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
      .map(([zone]) => zone)
  }, [allEntries])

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
    favorites,
    isFavoritesOnly,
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
    toggleFavoritesOnly: () => {
      setIsFavoritesOnly((current) => !current)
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
