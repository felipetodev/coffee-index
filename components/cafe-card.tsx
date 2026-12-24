"use client"

import Image from "next/image"
import Link from "next/link"
import { useRef, useState } from "react"
import { BadgeCheckIcon, MapPinIcon } from "lucide-react"

import { FavoriteButton } from "@/components/favorite-button"
import { isVerifiedCafe } from "@/lib/cafe-order"
import { formatProximity } from "@/lib/distance"
import type { CafeViewModel } from "@/lib/types"
import { cn } from "@/lib/utils"
import noPhotoImage from "@/public/cafe-no-photo.webp"

type CafeCardProps = {
  cafe: CafeViewModel
  index: number
  /** Meters to the closest location; null until the visitor shares theirs. */
  distance: number | null
  animateEntrance: boolean
  isFavorite: boolean
  isSignedIn: boolean
}

export function CafeCard({
  cafe,
  index,
  distance,
  animateEntrance,
  isFavorite,
  isSignedIn,
}: CafeCardProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [activePhoto, setActivePhoto] = useState(0)
  const photos = cafe.imagePlaceholders.filter((image) => image.src)
  const hasPhotos = photos.length > 0
  const features = cafe.features.slice(0, 3)
  const isAnimated = animateEntrance && index < 6

  function showPhoto(photo: number) {
    const scroller = scrollerRef.current
    scroller?.scrollTo({
      left: photo * scroller.clientWidth,
      behavior: "instant",
    })
  }

  return (
    <article
      className={cn(
        "group/cafe-card relative isolate aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-900 text-white",
        isAnimated &&
          "duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] fill-mode-both motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3"
      )}
      style={isAnimated ? { animationDelay: `${index * 40}ms` } : undefined}
    >
      <Link
        className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
        draggable={false}
        href={`/cafeterias/${cafe.slug}`}
      >
        {hasPhotos ? (
          <>
            {/* Touch swipes this scroller; a mouse scrubs it by moving across. */}
            <div
              className="flex size-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain"
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") showPhoto(0)
              }}
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse" || photos.length < 2) return
                const box = event.currentTarget.getBoundingClientRect()
                const ratio = (event.clientX - box.left) / box.width
                const photo = Math.floor(ratio * photos.length)
                showPhoto(Math.min(photos.length - 1, Math.max(0, photo)))
              }}
              onScroll={(event) => {
                const { scrollLeft, clientWidth } = event.currentTarget
                setActivePhoto(Math.round(scrollLeft / clientWidth))
              }}
              ref={scrollerRef}
              tabIndex={-1}
            >
              {photos.map((photo, photoIndex) => (
                <div
                  className="relative size-full shrink-0 snap-center"
                  key={photo.src}
                >
                  <Image
                    alt=""
                    className="object-cover"
                    draggable={false}
                    fill
                    loading={index < 3 && photoIndex === 0 ? "eager" : "lazy"}
                    sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
                    src={photo.src!}
                  />
                </div>
              ))}
            </div>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-black/75 via-black/40 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/90 via-black/50 to-transparent"
            />
          </>
        ) : (
          <>
            <Image
              alt=""
              className="object-cover"
              draggable={false}
              fill
              loading={index < 3 ? "eager" : "lazy"}
              sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
              src={noPhotoImage}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/45 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-black/70 to-transparent"
            />
          </>
        )}

        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            features.length > 0 &&
              "group-focus-within/cafe-card:translate-y-0 group-hover/cafe-card:translate-y-0 [@media(hover:hover)]:translate-y-8"
          )}
        >
          <h3 className="text-2xl leading-tight font-medium tracking-tight text-balance wrap-break-word">
            {cafe.name}
            {isVerifiedCafe(cafe) && (
              <BadgeCheckIcon
                aria-label="Verificado"
                className="ml-1.5 inline size-5 fill-[#3295F6] align-[-0.15em]"
                role="img"
              />
            )}
          </h3>
          <p className="text-sm text-white/80">
            {cafe.commune}
            {cafe.addresses.length > 1 && ` · ${cafe.addresses.length} sedes`}
          </p>
          {features.length > 0 && (
            <p className="mt-1 h-5 truncate text-sm text-white/80 transition-opacity duration-200 ease-out group-focus-within/cafe-card:opacity-100 group-hover/cafe-card:opacity-100 first-letter:uppercase [@media(hover:hover)]:opacity-0">
              {features.map((feature) => feature.label).join(", ")}
            </p>
          )}
        </div>
      </Link>

      {photos.length > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-3 flex gap-1"
        >
          {photos.map((photo, photoIndex) => (
            <span
              className={cn(
                "h-0.5 flex-1 rounded-full bg-white",
                photoIndex !== activePhoto && "opacity-35"
              )}
              key={photo.src}
            />
          ))}
        </div>
      )}

      {distance != null && (
        <p className="pointer-events-none absolute top-7 left-5 flex items-center gap-1.5 text-sm font-medium tabular-nums">
          <MapPinIcon className="size-4" />
          {formatProximity(distance)}
        </p>
      )}

      <FavoriteButton
        cafeId={cafe.id}
        className="absolute top-5 right-3 size-10 bg-transparent text-white shadow-none ring-0 backdrop-blur-none hover:bg-white/15 hover:text-white dark:hover:bg-white/15"
        initialFavorite={isFavorite}
        isSignedIn={isSignedIn}
      />
    </article>
  )
}
