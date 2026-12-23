"use client"

import Link from "next/link"
import { useMemo, useRef } from "react"
import { XIcon } from "lucide-react"

import { CafeCard } from "@/components/cafe-card"
import { CafeFilterBar } from "@/components/cafe-filter-bar"
import { CafeGallery } from "@/components/cafe-gallery"
import { CafePlanTable } from "@/components/cafe-plan-table"
import { FavoriteButton } from "@/components/favorite-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useCafeCatalog, type CafeCatalogState } from "@/hooks/use-cafe-catalog"
import { getCafePlan } from "@/lib/cafe-plans"
import { formatCafeCount } from "@/lib/cafe-search"
import type { CafeViewModel } from "@/lib/types"

type CafeCatalogProps = {
  /** Already in display order (verified first, shuffled on the server). */
  cafes: CafeViewModel[]
  canAddLocal?: boolean
  favoriteCafeIds?: string[]
  isSignedIn?: boolean
}

export function CafeCatalog({
  cafes,
  canAddLocal = true,
  favoriteCafeIds = [],
  isSignedIn = false,
}: CafeCatalogProps) {
  const mainRef = useRef<HTMLElement>(null)
  const cupsRef = useRef<HTMLDivElement>(null)
  const catalog = useCafeCatalog(cafes, showResultsStart)
  const { results, isFiltered, isNearby, hasInteracted, clear } = catalog
  const favoriteCafeIdSet = useMemo(
    () => new Set(favoriteCafeIds),
    [favoriteCafeIds]
  )
  const favoriteCafes = useMemo(
    () =>
      cafes
        .filter((cafe) => cafe.id && favoriteCafeIdSet.has(cafe.id))
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [cafes, favoriteCafeIdSet]
  )

  // The filter bar follows the scroll, so filters can change from the middle
  // of the list. Go back to the first result instead of leaving the visitor lost.
  function showResultsStart() {
    const main = mainRef.current
    if (main && main.getBoundingClientRect().top < 0) {
      main.scrollIntoView({ behavior: "instant", block: "start" })
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <CafePlanTable
        canAddLocal={canAddLocal}
        catalog={catalog}
        cupsRef={cupsRef}
      />

      {/* Overlaps the edge of the table, then sticks to the top. */}
      <div className="pointer-events-none sticky top-3 z-30 -mt-7 px-4">
        <div className="pointer-events-auto mx-auto max-w-2xl">
          <CafeFilterBar catalog={catalog} cupsRef={cupsRef} />
        </div>
      </div>

      {/* Tall enough to always scroll the table out and land under the bar. */}
      <main
        className="mx-auto flex min-h-svh w-full max-w-7xl flex-1 scroll-mt-7 flex-col gap-8 px-4 pt-12 pb-8 sm:px-6 lg:px-8"
        ref={mainRef}
      >
        {/* Favorites would push the results the visitor just asked for. */}
        {favoriteCafes.length > 0 && !isFiltered && !isNearby && (
          <FavoriteCafesCarousel
            cafes={favoriteCafes}
            isSignedIn={isSignedIn}
          />
        )}

        <section className="flex flex-col gap-5">
          <div className="flex min-h-8 items-center justify-between gap-4">
            <h2
              aria-live="polite"
              className="text-xl font-medium tracking-tight text-balance tabular-nums"
            >
              {describeResults(catalog)}
            </h2>
            {(isFiltered || isNearby) && (
              <Button
                className="shrink-0"
                onClick={clear}
                size="sm"
                variant="outline"
              >
                <XIcon data-icon="inline-start" />
                Limpiar
              </Button>
            )}
          </div>

          {results.length === 0 ? (
            <EmptyResults catalog={catalog} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map(({ cafe, distance }, index) => (
                <CafeCard
                  animateEntrance={!hasInteracted}
                  cafe={cafe}
                  distance={distance}
                  index={index}
                  isFavorite={Boolean(
                    cafe.id && favoriteCafeIdSet.has(cafe.id)
                  )}
                  isSignedIn={isSignedIn}
                  key={cafe.slug}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t bg-background">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <span>© 2026 The Coffee Index</span>
          <span aria-hidden="true">·</span>
          <Link className="hover:text-foreground" href="/privacidad">
            Privacidad
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            className="hover:text-foreground"
            href="/terminos-y-condiciones"
          >
            Términos
          </Link>
          <span aria-hidden="true">·</span>
          <a
            className="hover:text-foreground"
            href="mailto:contactme@felipetodev.com"
          >
            Contacto
          </a>
        </div>
      </footer>
    </div>
  )
}

/** "11 cafés para trabajar en Providencia" */
function describeResults({ filters, results, isNearby }: CafeCatalogState) {
  const names = new Intl.ListFormat("es", { type: "conjunction" })
  const parts = [formatCafeCount(results.length)]

  if (filters.plans.length > 0) {
    parts.push(
      `para ${names.format(filters.plans.map((id) => getCafePlan(id).phrase))}`
    )
  }
  if (filters.zones.length > 0) {
    parts.push(`en ${names.format(filters.zones)}`)
  }
  if (filters.query.trim()) parts.push(`con “${filters.query.trim()}”`)
  if (isNearby) parts.push("cerca de ti")

  return parts.join(" ")
}

/** Offers to remove exactly the filter in the way, and what it brings back. */
function EmptyResults({ catalog }: { catalog: CafeCatalogState }) {
  const { filters, count, update, clear } = catalog
  const relaxations = [
    ...(filters.query.trim()
      ? [{ label: `“${filters.query.trim()}”`, changes: { query: "" } }]
      : []),
    ...filters.plans.map((id) => ({
      label: getCafePlan(id).label,
      changes: { plans: filters.plans.filter((plan) => plan !== id) },
    })),
    ...(filters.zones.length > 0
      ? [{ label: filters.zones.join(", "), changes: { zones: [] } }]
      : []),
  ]
    .map((option) => ({ ...option, total: count(option.changes) }))
    .filter((option) => option.total > 0)

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-4 py-16 text-center">
      <p className="max-w-sm text-sm leading-6 text-muted-foreground">
        Ningún café calza con todo eso. Prueba quitando un filtro.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {relaxations.map((option) => (
          <Button
            key={option.label}
            onClick={() => update(option.changes)}
            variant="outline"
          >
            Quitar {option.label}
            <span className="text-muted-foreground tabular-nums">
              {option.total}
            </span>
          </Button>
        ))}
        <Button onClick={clear}>Ver todos</Button>
      </div>
    </div>
  )
}

function FavoriteCafesCarousel({
  cafes,
  isSignedIn,
}: {
  cafes: CafeViewModel[]
  isSignedIn: boolean
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium tracking-tight">Favoritos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            ¿Ya volviste a visitar tus cafeterías favoritas? Comparte tu
            experiencia con la comunidad.
          </p>
        </div>
        <Badge variant="secondary">{cafes.length}</Badge>
      </div>
      <CafeGallery
        className="[&_[data-slot=carousel-item]]:basis-[78%] [&_[data-slot=carousel-item]]:sm:basis-[42%] [&_[data-slot=carousel-item]]:lg:basis-[28%]"
        images={cafes.map((cafe) => ({
          label: cafe.name,
          href: `/cafeterias/${cafe.slug}`,
          src: cafe.imagePlaceholders[0]?.src,
        }))}
        itemClassName="min-h-44"
        name="Favoritos"
      />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {cafes.map((cafe) => (
          <FavoriteButton
            key={cafe.slug}
            cafeId={cafe.id}
            className="shadow-none"
            initialFavorite
            isSignedIn={isSignedIn}
          >
            {cafe.name}
          </FavoriteButton>
        ))}
      </div>
    </section>
  )
}
