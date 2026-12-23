import Image from "next/image"
import { HeartIcon } from "lucide-react"

import type { CafeViewModel } from "@/lib/types"
import { cn } from "@/lib/utils"
import noPhotoImage from "@/public/cafe-no-photo.webp"

/** Narrows the catalog to the visitor's favorites, on top of any filter. */
export function FavoritesToggle({
  favorites,
  isActive,
  onToggle,
}: {
  favorites: CafeViewModel[]
  isActive: boolean
  onToggle: () => void
}) {
  return (
    <button
      aria-pressed={isActive}
      className={cn(
        "flex h-11 shrink-0 items-center gap-2 rounded-full pr-4 pl-3.5 text-sm font-medium ring-1 transition-[background-color,color,scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-97",
        isActive
          ? "bg-primary text-primary-foreground ring-primary"
          : "ring-foreground/15 hover:bg-muted"
      )}
      onClick={onToggle}
      type="button"
    >
      <HeartIcon className="size-4.5 fill-red-500 text-red-500" />
      Favoritos
      <span aria-hidden="true" className="flex -space-x-2 pl-0.5">
        {favorites.slice(0, 3).map((cafe) => (
          <span
            className={cn(
              "relative size-7 overflow-hidden rounded-full bg-[#170C07] ring-2",
              isActive ? "ring-primary" : "ring-background"
            )}
            key={cafe.slug}
          >
            <Image
              alt=""
              className="object-cover"
              draggable={false}
              fill
              sizes="28px"
              src={
                cafe.imagePlaceholders.find((image) => image.src)?.src ??
                noPhotoImage
              }
            />
          </span>
        ))}
      </span>
      <span className="tabular-nums">{favorites.length}</span>
    </button>
  )
}
