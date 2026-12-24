"use client"

import { Dialog } from "@base-ui/react/dialog"
import {
  ArrowLeftIcon,
  BadgeCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRef, useState } from "react"

import { isVerifiedCafe } from "@/lib/cafe-order"
import type { CafeViewModel } from "@/lib/types"
import { cn } from "@/lib/utils"
import noPhotoImage from "@/public/cafe-no-photo.webp"

/** The catalog card, opened. On large screens it stays while the rest scrolls. */
export function CafeCover({ cafe }: { cafe: CafeViewModel }) {
  const photos = cafe.imagePlaceholders.flatMap((image) =>
    image.src ? [image.src] : []
  )
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [activePhoto, setActivePhoto] = useState(0)
  const [openPhoto, setOpenPhoto] = useState<number | null>(null)

  return (
    <div className="relative isolate h-[66svh] overflow-hidden bg-neutral-900 text-white lg:sticky lg:top-3 lg:m-3 lg:h-[calc(100svh-1.5rem)] lg:rounded-3xl">
      <div
        className="flex size-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain"
        onScroll={({ currentTarget }) =>
          setActivePhoto(
            Math.round(currentTarget.scrollLeft / currentTarget.clientWidth)
          )
        }
        ref={scrollerRef}
      >
        {photos.length > 0 ? (
          photos.map((src, index) => (
            <button
              aria-label={`Ampliar foto ${index + 1} de ${photos.length}`}
              className="relative size-full shrink-0 snap-center outline-none focus-visible:ring-4 focus-visible:ring-white/70 focus-visible:ring-inset"
              key={src}
              onClick={() => setOpenPhoto(index)}
              type="button"
            >
              <Image
                alt={`${cafe.name}, foto ${index + 1}`}
                className="object-cover"
                draggable={false}
                fill
                loading={index === 0 ? "eager" : "lazy"}
                sizes="(min-width: 1024px) 45vw, 100vw"
                src={src}
              />
            </button>
          ))
        ) : (
          <Image
            alt=""
            className="object-cover"
            draggable={false}
            fill
            loading="eager"
            sizes="(min-width: 1024px) 45vw, 100vw"
            src={noPhotoImage}
          />
        )}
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

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 pb-12 lg:p-8">
        <h1 className="text-5xl leading-[0.95] font-medium tracking-tighter text-balance wrap-break-word xl:text-7xl">
          {cafe.name}
          {isVerifiedCafe(cafe) && (
            <BadgeCheckIcon
              aria-label="Verificado"
              className="ml-2 inline size-7 fill-[#3295F6] align-baseline xl:size-9"
              role="img"
            />
          )}
        </h1>
        <p className="text-lg text-white/85">
          {cafe.commune}
          {cafe.addresses.length > 1 && `, ${cafe.addresses.length} sedes`}
        </p>
        {photos.length > 1 && (
          <div className="pointer-events-auto mt-3 flex gap-1.5">
            {photos.map((src, index) => (
              <button
                aria-current={index === activePhoto}
                aria-label={`Ver foto ${index + 1}`}
                className="group/bar h-6 flex-1 outline-none"
                key={src}
                onClick={() => {
                  const scroller = scrollerRef.current
                  scroller?.scrollTo({
                    left: index * scroller.clientWidth,
                    behavior: "smooth",
                  })
                }}
                type="button"
              >
                <span
                  className={cn(
                    "block h-0.5 rounded-full bg-white transition-opacity duration-200 ease-out group-hover/bar:opacity-100 group-focus-visible/bar:ring-3 group-focus-visible/bar:ring-white/60",
                    index !== activePhoto && "opacity-35"
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <PhotoViewer
        index={openPhoto}
        name={cafe.name}
        onChange={setOpenPhoto}
        photos={photos}
      />
    </div>
  )
}

/** Whole photos, uncropped, in full screen. A null `index` means closed. */
function PhotoViewer({
  photos,
  name,
  index,
  onChange,
}: {
  photos: string[]
  name: string
  index: number | null
  onChange: (index: number | null) => void
}) {
  // Keeps the last photo on screen while the dialog fades out.
  const [shown, setShown] = useState(0)
  if (index !== null && index !== shown) setShown(index)
  const swipeStart = useRef<number | null>(null)

  function go(step: number) {
    onChange((shown + step + photos.length) % photos.length)
  }

  const arrowClassName =
    "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/60 max-sm:hidden"

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (!open) onChange(null)
      }}
      open={index !== null}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/92 transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          className="fixed inset-0 z-50 text-white transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:data-ending-style:scale-98 motion-safe:data-starting-style:scale-98"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") go(1)
            if (event.key === "ArrowLeft") go(-1)
          }}
          onPointerDown={(event) => {
            swipeStart.current = event.clientX
          }}
          onPointerUp={(event) => {
            const moved = event.clientX - (swipeStart.current ?? event.clientX)
            swipeStart.current = null
            if (Math.abs(moved) > 40) go(moved < 0 ? 1 : -1)
          }}
        >
          <Dialog.Title className="sr-only">Fotos de {name}</Dialog.Title>
          <div className="absolute inset-x-0 inset-y-16 touch-pan-y select-none sm:inset-x-16">
            {photos[shown] && (
              <Image
                alt={`${name}, foto ${shown + 1} de ${photos.length}`}
                className="object-contain"
                draggable={false}
                fill
                loading="eager"
                sizes="100vw"
                src={photos[shown]}
              />
            )}
          </div>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-sm text-white/75 tabular-nums">
            {shown + 1} de {photos.length}
          </p>
          {photos.length > 1 && (
            <>
              <button
                aria-label="Foto anterior"
                className={cn(arrowClassName, "left-3")}
                onClick={() => go(-1)}
                type="button"
              >
                <ChevronLeftIcon />
              </button>
              <button
                aria-label="Foto siguiente"
                className={cn(arrowClassName, "right-3")}
                onClick={() => go(1)}
                type="button"
              >
                <ChevronRightIcon />
              </button>
            </>
          )}
          <Dialog.Close
            aria-label="Cerrar"
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/60"
          >
            <XIcon />
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
