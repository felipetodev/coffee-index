"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { HeartIcon } from "lucide-react"
import { toast } from "sonner"

import { toggleCafeFavoriteAction } from "@/app/cafeterias/[slug]/actions"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function FavoriteButton({
  cafeId,
  className,
  initialFavorite,
  isSignedIn,
}: {
  cafeId?: string
  className?: string
  initialFavorite: boolean
  isSignedIn: boolean
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isFavorite, setIsFavorite] = useState(initialFavorite)
  const [serverFavorite, setServerFavorite] = useState(initialFavorite)

  // The server is the source of truth once it sends a new value.
  if (serverFavorite !== initialFavorite) {
    setServerFavorite(initialFavorite)
    setIsFavorite(initialFavorite)
  }

  if (!cafeId) return null

  const favoriteButtonClassName =
    "rounded-full bg-background/75 text-foreground shadow-sm ring-1 ring-border backdrop-blur hover:bg-background"

  if (!isSignedIn) {
    return (
      <Button
        aria-label="Inicia sesión para guardar favoritos"
        className={cn(favoriteButtonClassName, className)}
        nativeButton={false}
        render={<Link href="/sign-in" />}
        size="icon"
        title="Inicia sesión para guardar favoritos"
        variant="ghost"
      >
        <HeartIcon className="size-5" />
      </Button>
    )
  }

  // Feedback lives here and not in an effect: in the favorites view the card
  // unmounts as soon as it is removed.
  function toggle(id: string) {
    startTransition(async () => {
      const formData = new FormData()
      formData.set("cafeId", id)
      // One toast per cafe, so an outdated "Deshacer" never stays around.
      const toastId = `favorite-${id}`

      try {
        const result = await toggleCafeFavoriteAction({}, formData)

        if (result.error) {
          toast.error(result.error, { id: toastId, action: undefined })
          return
        }

        setIsFavorite(result.isFavorite ?? false)
        toast.success(result.success, {
          id: toastId,
          duration: result.isFavorite ? undefined : 7000,
          action: result.isFavorite
            ? undefined
            : { label: "Deshacer", onClick: () => toggle(id) },
        })
        router.refresh()
      } catch {
        toast.error("No pudimos actualizar tus favoritos. Intenta de nuevo.", {
          id: toastId,
          action: undefined,
        })
      }
    })
  }

  return (
    <Button
      aria-label={isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
      aria-pressed={isFavorite}
      className={cn(favoriteButtonClassName, className)}
      disabled={isPending}
      onClick={() => toggle(cafeId)}
      size="icon"
      title="Favorito"
      type="button"
      variant="ghost"
    >
      <HeartIcon
        className={cn("size-5", isFavorite && "fill-red-500 text-red-500")}
      />
    </Button>
  )
}
