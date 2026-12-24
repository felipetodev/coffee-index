import { ArrowLeftIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"

import noPhotoImage from "@/public/cafe-no-photo.webp"

/** Same look as the cover of a published cafe, with room to write on it. */
export function NewCafeCover({
  photoUrl,
  commune,
  children,
}: {
  photoUrl?: string
  commune: string
  children: ReactNode
}) {
  return (
    <div className="relative isolate h-[62svh] overflow-hidden bg-neutral-900 text-white lg:sticky lg:top-3 lg:m-3 lg:h-[calc(100svh-1.5rem)] lg:rounded-3xl">
      <div className="absolute inset-0">
        <Image
          alt=""
          className="object-cover"
          fill
          loading="eager"
          sizes="(min-width: 1024px) 45vw, 100vw"
          src={photoUrl ?? noPhotoImage}
        />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-black/60 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/90 via-black/45 to-transparent"
      />
      <Link
        aria-label="Volver al catálogo"
        className="absolute top-3 left-3 grid size-11 place-items-center rounded-full bg-black/35 backdrop-blur-sm transition-[background-color,scale] duration-150 ease-out outline-none hover:bg-black/55 focus-visible:ring-3 focus-visible:ring-white/70 active:scale-95 lg:top-4 lg:left-4"
        href="/"
      >
        <ArrowLeftIcon className="size-5" />
      </Link>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-start gap-2 p-5 pb-12 lg:p-8">
        {children}
        {commune && <p className="text-lg text-white/85">{commune}</p>}
      </div>
    </div>
  )
}
