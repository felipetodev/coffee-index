"use client"

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  PauseIcon,
  PlayIcon,
} from "lucide-react"
import Image from "next/image"
import { useRef, useState } from "react"

import { edgeToEdge } from "@/app/cafeterias/[slug]/edge-to-edge"
import type { InstagramPost } from "@/lib/data/instagram"
import type { CafeLink } from "@/lib/social-links"
import { cn } from "@/lib/utils"

const pill =
  "pointer-events-none absolute bottom-3 left-3 flex h-8 items-center gap-1.5 rounded-full bg-white/95 px-3 text-xs font-medium text-black opacity-0 transition-opacity duration-150 ease-out [@media(hover:hover)]:group-hover/post:opacity-100"

const pillContent = (
  <>
    <span>Ver en Instagram</span>
    <ExternalLinkIcon className="size-3.5" />
  </>
)

/** The photo holds still; it only dims to bring the label forward. */
function HoverShade() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-black/25 opacity-0 transition-opacity duration-150 ease-out [@media(hover:hover)]:group-hover/post:opacity-100"
    />
  )
}

/** A photo opens the post; a reel plays right there. */
function InstagramTile({
  post,
  className,
}: {
  post: InstagramPost
  className?: string
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const frame = cn(
    "group/post relative block shrink-0 overflow-hidden bg-muted outline-none",
    className
  )

  if (post.type === "image") {
    return (
      <a
        aria-label="Ver publicación en Instagram"
        className={cn(
          frame,
          "focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
        )}
        draggable={false}
        href={post.postUrl}
        rel="noreferrer"
        target="_blank"
      >
        <Image
          alt=""
          className="object-cover"
          draggable={false}
          fill
          sizes="(min-width: 640px) 260px, 60vw"
          src={post.url}
        />
        <HoverShade />
        <span
          className={cn(
            pill,
            "group-focus-visible/post:opacity-100 [@media(hover:none)]:hidden"
          )}
        >
          {pillContent}
        </span>
      </a>
    )
  }

  function toggle() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
  }

  return (
    <div className={frame}>
      <video
        className="size-full object-cover"
        loop
        muted
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        playsInline
        preload="metadata"
        ref={videoRef}
        // The fragment makes iOS paint the first frame instead of a blank box.
        src={`${post.url}#t=0.1`}
      />
      <HoverShade />
      <button
        aria-label={isPlaying ? "Pausar reel" : "Reproducir reel"}
        className="group/play absolute inset-0 grid place-items-center outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
        onClick={toggle}
        type="button"
      >
        <span
          className={cn(
            "grid size-12 place-items-center rounded-full bg-black/55 text-white transition-[opacity,scale] duration-150 ease-out group-active/play:scale-95",
            isPlaying &&
              "opacity-0 group-focus-visible/play:opacity-100 [@media(hover:hover)]:group-hover/post:opacity-100"
          )}
        >
          {isPlaying ? (
            <PauseIcon className="size-5 fill-current" />
          ) : (
            <PlayIcon className="size-5 translate-x-px fill-current" />
          )}
        </span>
      </button>
      {/* Touch has no hover, and here a tap plays: the link has to stay. */}
      <a
        aria-label="Ver reel en Instagram"
        className={cn(
          pill,
          "pointer-events-auto outline-none hover:bg-white focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring [@media(hover:none)]:bg-black/55 [@media(hover:none)]:px-2 [@media(hover:none)]:text-white [@media(hover:none)]:opacity-100 [@media(hover:none)]:[&>span]:hidden"
        )}
        href={post.postUrl}
        rel="noreferrer"
        target="_blank"
      >
        {pillContent}
      </a>
    </div>
  )
}

/** Swipes on touch, up to the edge of the screen; a mouse gets arrows. */
export function InstagramCarousel({
  posts,
  link,
}: {
  posts: InstagramPost[]
  link: CafeLink
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState<"start" | "end" | null>("start")

  function scroll(direction: 1 | -1) {
    const row = rowRef.current
    row?.scrollBy({
      left: direction * row.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    })
  }
  const arrow =
    "grid size-10 place-items-center rounded-full border transition-[background-color,opacity,scale] duration-150 ease-out outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 disabled:pointer-events-none disabled:opacity-35"

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-2xl font-medium tracking-tight">
            Lo último del local
          </h2>
          <a
            className="flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            href={link.url}
            rel="noreferrer"
            target="_blank"
          >
            {link.label}
            <ExternalLinkIcon className="size-3.5" />
          </a>
        </div>
        <div className="flex gap-1.5 [@media(hover:none)]:hidden">
          <button
            aria-label="Publicaciones anteriores"
            className={arrow}
            disabled={edge === "start"}
            onClick={() => scroll(-1)}
            type="button"
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <button
            aria-label="Más publicaciones"
            className={arrow}
            disabled={edge === "end"}
            onClick={() => scroll(1)}
            type="button"
          >
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
      </div>
      <div
        className={cn(
          "flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain",
          edgeToEdge
        )}
        onScroll={({ currentTarget: row }) =>
          setEdge(
            row.scrollLeft < 8
              ? "start"
              : row.scrollLeft + row.clientWidth > row.scrollWidth - 8
                ? "end"
                : null
          )
        }
        ref={rowRef}
      >
        {posts.map((post) => (
          <InstagramTile
            className="aspect-[4/5] w-[62%] snap-start rounded-2xl sm:w-60"
            key={post.postUrl}
            post={post}
          />
        ))}
      </div>
    </section>
  )
}
