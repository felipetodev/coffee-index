"use client"

import {
  ArrowRightIcon,
  ExternalLinkIcon,
  LocateFixedIcon,
  NavigationIcon,
  ShareIcon,
  SparklesIcon,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { CafeCover } from "@/app/cafeterias/[slug]/cafe-cover"
import { CafeHours, useNow } from "@/app/cafeterias/[slug]/cafe-hours"
import { CafeReviews } from "@/app/cafeterias/[slug]/cafe-reviews"
import { InstagramCarousel } from "@/app/cafeterias/[slug]/instagram-carousel"
import { NearbyCafes } from "@/app/cafeterias/[slug]/nearby-cafes"
import { CafeAchievements } from "@/components/cafe-achievements"
import { CafeMap } from "@/components/cafe-map"
import { FavoriteButton } from "@/components/favorite-button"
import { ReactMarkdown } from "@/components/ui/markdown"
import { isVerifiedCafe } from "@/lib/cafe-order"
import { getCafePlan, type CafePlanId } from "@/lib/cafe-plans"
import { getWeeks } from "@/lib/cafe-schedule"
import type { CafeAchievementViewModel } from "@/lib/data/achievements"
import type { NearbyCafe } from "@/lib/data/cafes"
import type { EventViewModel } from "@/lib/data/events"
import type { InstagramPost } from "@/lib/data/instagram"
import type { CafeReviewViewModel, ViewerCafeState } from "@/lib/data/reviews"
import {
  formatProximity,
  nearestLocationMeters,
  type Coordinates,
} from "@/lib/distance"
import { googleMapsDirectionsUrl } from "@/lib/google-maps"
import { getCafeLinks } from "@/lib/social-links"
import type { CafeViewModel, MapLocation } from "@/lib/types"
import { cn } from "@/lib/utils"

type CafeProfileProps = {
  cafe: CafeViewModel
  plans: CafePlanId[]
  event: EventViewModel | null
  achievements: CafeAchievementViewModel[]
  instagramPosts: InstagramPost[]
  reviews: CafeReviewViewModel[]
  /** One list per entry of `cafe.locations`. */
  nearbyCafes: NearbyCafe[][]
  viewer: ViewerCafeState
  /** ISO date of the render, for the first "Abierto ahora". */
  serverNow: string
}

export function CafeProfile({
  cafe,
  plans,
  event,
  achievements,
  instagramPosts,
  reviews,
  nearbyCafes,
  viewer,
  serverNow,
}: CafeProfileProps) {
  const now = useNow(serverNow)
  const locations = cafe.locations.filter((option) => option.address.trim())
  const [selected, setSelected] = useState(0)
  const location: MapLocation | undefined = locations[selected]
  const nearby = location && nearbyCafes[cafe.locations.indexOf(location)]
  const weeks = getWeeks(
    locations.map((option) => option.address),
    cafe.hoursText
  )
  const links = getCafeLinks(cafe)
  const details = [
    ...new Set([
      ...cafe.features.map((feature) => feature.label),
      ...cafe.tags,
    ]),
  ]

  return (
    <main className="min-h-svh bg-background lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <CafeCover cafe={cafe} />

      {/* On small screens it's a sheet over the photo. */}
      <div className="relative z-10 -mt-7 rounded-t-3xl bg-background lg:mt-0 lg:rounded-none">
        <div className="mx-auto flex max-w-2xl flex-col gap-14 px-5 pt-8 pb-16 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in motion-safe:slide-in-from-bottom-4 sm:px-8 lg:pt-24">
          <section className="flex flex-col gap-5">
            {event && <EventLink event={event} now={now} />}
            {locations.length > 1 && (
              <div
                aria-label="Sedes"
                className="flex flex-wrap gap-1.5"
                role="group"
              >
                {locations.map(({ address }, index) => (
                  <button
                    aria-pressed={index === selected}
                    className={cn(
                      "h-9 max-w-full truncate rounded-full border px-3.5 text-sm transition-[background-color,color,scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97]",
                      index === selected
                        ? "border-foreground bg-foreground text-background"
                        : "hover:bg-muted"
                    )}
                    key={address}
                    onClick={() => setSelected(index)}
                    type="button"
                  >
                    {address.split(",")[0]}
                  </button>
                ))}
              </div>
            )}
            <CafeHours
              hoursText={cafe.hoursText}
              now={now}
              week={weeks[selected] ?? null}
            />
          </section>

          <section className="flex flex-col gap-6">
            {cafe.description && (
              <ReactMarkdown containerClassName="flex flex-col gap-4 text-pretty wrap-break-word [&_p]:line-clamp-none [&_p]:text-xl [&_p]:leading-relaxed [&_p]:text-foreground">
                {cafe.description}
              </ReactMarkdown>
            )}
            {plans.length > 0 && (
              <ul
                aria-label="Bueno para"
                className="flex flex-wrap gap-x-6 gap-y-3"
              >
                {plans.map((id) => {
                  const plan = getCafePlan(id)
                  return (
                    <li
                      className="flex items-center gap-2 font-medium"
                      key={id}
                    >
                      <plan.icon className="size-5" strokeWidth={1.75} />
                      {plan.label}
                    </li>
                  )
                })}
              </ul>
            )}
            {details.length > 0 && (
              <p className="text-muted-foreground first-letter:uppercase">
                {details.join(", ")}
              </p>
            )}
            <CafeAchievements achievements={achievements} />
          </section>

          {instagramPosts.length > 0 && links[0] && (
            <InstagramCarousel link={links[0]} posts={instagramPosts} />
          )}

          {location && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <h2 className="text-2xl font-medium tracking-tight">
                  {location.address.replace(/[\s,]+$/, "")}
                </h2>
                <Proximity location={location} />
              </div>
              <CafeMap
                address={location.address}
                className="h-80 rounded-2xl"
                commune={cafe.commune}
                name={cafe.name}
              />
            </section>
          )}

          <CafeReviews
            cafeSlug={cafe.slug}
            hasOwnReview={viewer.ownReview !== null}
            reviews={reviews}
          />

          {nearby && nearby.length > 0 && (
            // Each branch starts its own row from the first card.
            <NearbyCafes cafes={nearby} key={selected} now={now} />
          )}

          <footer className="flex flex-col gap-4 border-t pt-6 text-sm">
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {links.map((link) => (
                <a
                  className="flex items-center gap-1.5 rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  href={link.url}
                  key={link.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  {link.label}
                  <ExternalLinkIcon className="size-3.5" />
                </a>
              ))}
            </div>
            {!isVerifiedCafe(cafe) && cafe.workspaceId && (
              <p className="text-muted-foreground">
                ¿Es tu cafetería?{" "}
                <Link
                  className="font-medium text-foreground underline underline-offset-4"
                  href={`/claim/${cafe.workspaceId}`}
                >
                  Verifícala y edita su info
                </Link>
              </p>
            )}
          </footer>
        </div>

        <div className="pointer-events-none sticky bottom-4 z-20 flex justify-center px-4 pb-2">
          <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-background p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_10px_28px_-8px_rgb(0_0_0/0.35)] ring-1 ring-foreground/10 dark:bg-popover">
            {location && (
              <a
                className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-medium text-primary-foreground transition-[background-color,scale] duration-150 ease-out outline-none hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97]"
                href={googleMapsDirectionsUrl(
                  cafe.name,
                  location.address,
                  cafe.commune
                )}
                rel="noreferrer"
                target="_blank"
              >
                <NavigationIcon className="size-4" />
                Cómo llegar
              </a>
            )}
            <FavoriteButton
              cafeId={cafe.id}
              className="size-11 bg-transparent shadow-none ring-0 backdrop-blur-none hover:bg-muted dark:hover:bg-muted"
              initialFavorite={viewer.isFavorite}
              isSignedIn={viewer.isSignedIn}
            />
            <ShareButton cafe={cafe} />
          </div>
        </div>
      </div>
    </main>
  )
}

function EventLink({ event, now }: { event: EventViewModel; now: Date }) {
  const startsAt = new Date(event.startsAt)
  return (
    <Link
      className="group flex items-center gap-3 rounded-2xl bg-amber-100 px-4 py-3 text-sm text-amber-950 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-amber-400/15 dark:text-amber-100"
      href={`/eventos/${event.slug}`}
    >
      <SparklesIcon className="size-4 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">{event.title}</span>
        <span className="opacity-80">
          {startsAt <= now
            ? "Pasando ahora"
            : new Intl.DateTimeFormat("es-CL", {
                weekday: "long",
                day: "numeric",
                month: "long",
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "America/Santiago",
              }).format(startsAt)}
        </span>
      </span>
      <ArrowRightIcon className="size-4 shrink-0 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
    </Link>
  )
}

/** Asks for the visitor's position only when they want to know. */
function Proximity({ location }: { location: MapLocation }) {
  const [origin, setOrigin] = useState<Coordinates | null>(null)
  const [isLocating, setIsLocating] = useState(false)
  const meters = origin && nearestLocationMeters(origin, [location])

  if (location.lat == null || location.lng == null) return null

  if (meters != null) {
    return (
      <p aria-live="polite" className="text-sm font-medium">
        {formatProximity(meters)} desde donde estás
      </p>
    )
  }

  function locate() {
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setIsLocating(false)
        setOrigin({ lat: coords.latitude, lng: coords.longitude })
      },
      () => {
        setIsLocating(false)
        toast.error("No pudimos ver tu ubicación. Revisa los permisos.", {
          id: "location",
        })
      },
      { timeout: 10_000, maximumAge: 300_000 }
    )
  }

  return (
    <button
      className="flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      disabled={isLocating}
      onClick={locate}
      type="button"
    >
      <LocateFixedIcon className="size-4" />
      {isLocating ? "Buscándote…" : "¿A cuánto estoy?"}
    </button>
  )
}

function ShareButton({ cafe }: { cafe: CafeViewModel }) {
  async function share() {
    const url = `${window.location.origin}/cafeterias/${cafe.slug}`
    if (window.matchMedia("(pointer: coarse)").matches && navigator.share) {
      // Closing the share sheet also rejects; there's nothing to report.
      await navigator.share({ title: cafe.name, url }).catch(() => {})
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copiado", { id: "share" })
    } catch {
      toast.error("No pudimos copiar el link", { id: "share" })
    }
  }

  return (
    <button
      aria-label="Compartir"
      className="grid size-11 shrink-0 place-items-center rounded-full transition-[background-color,scale] duration-150 ease-out outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95"
      onClick={() => void share()}
      type="button"
    >
      <ShareIcon className="size-5" />
    </button>
  )
}
