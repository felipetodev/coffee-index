import Image from "next/image"
import Link from "next/link"

import { edgeToEdge } from "@/app/cafeterias/[slug]/edge-to-edge"
import { getStatus, parseSchedules } from "@/lib/cafe-schedule"
import type { NearbyCafe } from "@/lib/data/cafes"
import { formatProximity } from "@/lib/distance"
import { cn } from "@/lib/utils"
import noPhotoImage from "@/public/cafe-no-photo.webp"

export function NearbyCafes({
  cafes,
  now,
}: {
  cafes: NearbyCafe[]
  now: Date
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium tracking-tight">
        Para seguir caminando
      </h2>
      <div
        className={cn(
          "flex snap-x [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain",
          edgeToEdge
        )}
      >
        {cafes.map((cafe) => (
          <NearbyCard cafe={cafe} key={cafe.slug} now={now} />
        ))}
      </div>
    </section>
  )
}

function NearbyCard({ cafe, now }: { cafe: NearbyCafe; now: Date }) {
  // With several branches, one label can't speak for all of them.
  const schedules = parseSchedules(cafe.hoursText)
  const status =
    schedules?.length === 1 ? getStatus(schedules[0].week, now) : null

  return (
    <Link
      className="relative isolate block aspect-[4/5] w-48 shrink-0 snap-start overflow-hidden rounded-2xl bg-neutral-900 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
      href={`/cafeterias/${cafe.slug}`}
    >
      <Image
        alt=""
        className="object-cover"
        draggable={false}
        fill
        sizes="192px"
        src={cafe.photo ?? noPhotoImage}
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/90 via-black/50 to-transparent"
      />
      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-4 text-sm text-white/80">
        <span className="text-lg leading-tight font-medium tracking-tight text-white">
          {cafe.name}
        </span>
        {formatProximity(cafe.meters)}
        {status && (
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                status.tone === "open" && "bg-emerald-500",
                status.tone === "closing" && "bg-amber-500",
                status.tone === "closed" && "bg-red-500"
              )}
            />
            {status.label}
          </span>
        )}
      </span>
    </Link>
  )
}
