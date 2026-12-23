"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { CoffeeIcon, LocateFixedIcon, SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { AuthControls } from "@/components/auth-controls"
import { CafeCard } from "@/components/cafe-card"
import { CafeGallery } from "@/components/cafe-gallery"
import { FavoriteButton } from "@/components/favorite-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isVerifiedCafe } from "@/lib/cafe-order"
import { nearestLocationMeters, type Coordinates } from "@/lib/distance"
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
  const [query, setQuery] = useState("")
  const [commune, setCommune] = useState("Todas")
  const [selectedFeature, setSelectedFeature] = useState("Todas")
  const [origin, setOrigin] = useState<Coordinates | null>(null)
  const [isLocating, setIsLocating] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  // Every server render reshuffles, and saving a favorite triggers one. Keep the
  // first order so cards do not jump while the visitor is browsing.
  const [initialOrder] = useState(
    () => new Map(cafes.map((cafe, index) => [cafe.slug, index]))
  )
  const favoriteCafeIdSet = useMemo(
    () => new Set(favoriteCafeIds),
    [favoriteCafeIds]
  )

  const distances = useMemo(
    () =>
      new Map(
        origin
          ? cafes.map((cafe) => [
              cafe.slug,
              nearestLocationMeters(origin, cafe.locations),
            ])
          : []
      ),
    [cafes, origin]
  )

  const orderedCafes = useMemo(() => {
    const position = (cafe: CafeViewModel) =>
      initialOrder.get(cafe.slug) ?? initialOrder.size
    const distance = (cafe: CafeViewModel) =>
      distances.get(cafe.slug) ?? Number.MAX_SAFE_INTEGER

    return [...cafes].sort(
      (a, b) =>
        Number(isVerifiedCafe(b)) - Number(isVerifiedCafe(a)) ||
        distance(a) - distance(b) ||
        position(a) - position(b)
    )
  }, [cafes, distances, initialOrder])

  const filteredCafes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return orderedCafes.filter((cafe) => {
      const matchesCommune = commune === "Todas" || cafe.commune === commune
      const matchesFeature =
        selectedFeature === "Todas" ||
        cafe.features.some((feature) => feature.slug === selectedFeature)
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [
          cafe.name,
          cafe.commune,
          cafe.instagram,
          cafe.addresses.join(" "),
          cafe.features.map((feature) => feature.label).join(" "),
          cafe.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery)

      return matchesCommune && matchesFeature && matchesQuery
    })
  }, [orderedCafes, commune, query, selectedFeature])

  const favoriteCafes = useMemo(
    () =>
      cafes
        .filter((cafe) => cafe.id && favoriteCafeIdSet.has(cafe.id))
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [cafes, favoriteCafeIdSet]
  )

  const communes = useMemo(
    () =>
      Array.from(new Set(cafes.map((cafe) => cafe.commune))).sort((a, b) =>
        a.localeCompare(b, "es")
      ),
    [cafes]
  )

  const features = useMemo(
    () =>
      Array.from(
        new Map(
          cafes.flatMap((cafe) =>
            cafe.features.map((feature) => [feature.slug, feature] as const)
          )
        ).values()
      ).sort((a, b) => a.label.localeCompare(b.label, "es")),
    [cafes]
  )

  function toggleNearby() {
    setHasInteracted(true)

    if (origin) {
      setOrigin(null)
      return
    }

    if (!navigator.geolocation) {
      toast.error("Tu navegador no permite compartir la ubicación.")
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({ lat: coords.latitude, lng: coords.longitude })
        setIsLocating(false)
      },
      () => {
        toast.error(
          "No pudimos obtener tu ubicación. Revisa el permiso o filtra por comuna."
        )
        setIsLocating(false)
      },
      { maximumAge: 5 * 60 * 1000, timeout: 10_000 }
    )
  }

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b bg-background/95">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CoffeeIcon />
              The Coffee Index
            </p>
            <div className="flex shrink-0 items-center gap-2">
              {canAddLocal && (
                <Button
                  className="h-10 rounded-full px-4"
                  nativeButton={false}
                  render={<Link href="/anade-tu-local" />}
                  variant="ghost"
                  size="sm"
                >
                  Añade tu local
                </Button>
              )}
              <AuthControls />
            </div>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h1 className="mt-2 text-3xl font-medium tracking-tight sm:text-4xl">
                The index of specialty coffee culture in Chile.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                Cafeterías, barras y tostadores para guardar, visitar y volver a
                encontrar
              </p>
            </div>
            <div className="w-fit rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              {cafes.length} lugares recomendados
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(20rem,1fr)_minmax(0,auto)] lg:items-center">
            <label className="relative block">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="cafe-search-input"
                className="h-11 pl-9"
                placeholder="Buscar por cafetería, comuna, dirección o estilo"
                value={query}
                onChange={(event) => {
                  setHasInteracted(true)
                  setQuery(event.target.value)
                }}
              />
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              <Button
                aria-pressed={Boolean(origin)}
                disabled={isLocating}
                onClick={toggleNearby}
                size="sm"
                variant={origin ? "default" : "outline"}
              >
                <LocateFixedIcon data-icon="inline-start" />
                {isLocating ? "Buscando…" : "Cerca de mí"}
              </Button>
              {["Todas", ...communes].map((item) => (
                <Button
                  key={item}
                  variant={commune === item ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setHasInteracted(true)
                    setCommune(item)
                  }}
                >
                  {item}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[{ slug: "Todas", label: "Todas" }, ...features].map((feature) => (
              <Button
                key={feature.slug}
                variant={
                  selectedFeature === feature.slug ? "default" : "outline"
                }
                size="sm"
                onClick={() => {
                  setHasInteracted(true)
                  setSelectedFeature(feature.slug)
                }}
              >
                {feature.label}
              </Button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        {favoriteCafes.length > 0 && (
          <FavoriteCafesCarousel
            cafes={favoriteCafes}
            isSignedIn={isSignedIn}
          />
        )}

        <section className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-xl font-medium tracking-tight">
              {filteredCafes.length} resultados
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Usa los filtros para encontrar cafés tranquilos, con brunch, aptos
              para trabajar o simplemente pasar un buen rato
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCafes.map((cafe, index) => (
            <CafeCard
              animateEntrance={!hasInteracted}
              cafe={cafe}
              distance={distances.get(cafe.slug) ?? null}
              index={index}
              isFavorite={Boolean(cafe.id && favoriteCafeIdSet.has(cafe.id))}
              isSignedIn={isSignedIn}
              key={cafe.slug}
            />
          ))}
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
