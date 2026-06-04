"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ExternalLinkIcon,
  PauseIcon,
  PlayIcon,
  SendIcon,
  StarIcon,
  TrashIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  submitCafeReviewAction,
  type ReviewActionState,
} from "@/app/cafeterias/[slug]/actions"
import {
  PhotoUploadFields,
  useSelectedUploadFiles,
} from "@/components/photo-upload-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import type { InstagramPost } from "@/lib/data/instagram"
import type { CafeReviewViewModel, ViewerCafeState } from "@/lib/data/reviews"
import { instagramUrl } from "@/lib/social-links"
import { cn } from "@/lib/utils"

const reviewInitialState: ReviewActionState = {}
const minReviewLength = 80
const maxReviewPhotos = 3
const maxPhotoSizeBytes = 5 * 1024 * 1024 // 5 MB

export function CafeEngagement({
  approvedReviews,
  cafeInstagram,
  cafeId,
  cafeSlug,
  instagramPosts,
  viewerState,
  isMobile,
}: {
  approvedReviews: CafeReviewViewModel[]
  cafeInstagram: string
  cafeId?: string
  cafeSlug: string
  instagramPosts: InstagramPost[]
  viewerState: ViewerCafeState
  isMobile?: boolean
}) {
  if (!cafeId) {
    return null
  }

  return (
    <section className={cn("gap-4", isMobile ? "md:hidden" : "hidden md:grid")}>
      <Card className="mb-4 rounded-lg md:mb-auto">
        <CardHeader>
          <CardTitle>Comunidad</CardTitle>
          <CardDescription>
            Comparte tu experiencia para ayudar a otros a descubrir lo mejor de
            este local.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            nativeButton={false}
            render={<Link href={`/cafeterias/${cafeSlug}/review`} />}
          >
            <StarIcon data-icon="inline-start" />
            {viewerState.ownReview ? "Editar review" : "Escribir una review"}
          </Button>
          {!viewerState.isSignedIn ? (
            <Button
              nativeButton={false}
              render={<Link href="/sign-in" />}
              variant="outline"
            >
              Iniciar sesión
            </Button>
          ) : null}
        </CardContent>
      </Card>
      <ApprovedReviews reviews={approvedReviews} />
      <InstagramPostsCarousel
        cafeInstagram={cafeInstagram}
        posts={instagramPosts}
      />
    </section>
  )
}

export function CafeReviewForm({
  cafeId,
  cafeName,
  viewerState,
}: {
  cafeId: string
  cafeName: string
  viewerState: ViewerCafeState
}) {
  const [state, formAction, isPending] = useActionState(
    submitCafeReviewAction,
    reviewInitialState
  )
  const router = useRouter()
  const [rating, setRating] = useState(viewerState.ownReview?.rating ?? 0)
  const [selectedFiles, setSelectedFiles] = useSelectedUploadFiles()
  const defaultBody = viewerState.ownReview?.body ?? ""
  const [body, setBody] = useState<string>(defaultBody)
  const ownStatus = viewerState.ownReview?.status
  const disabled = isPending || !viewerState.canSubmitReview
  const isReviewApproved = ownStatus === "approved"
  const isBodyUnchanged = body === defaultBody

  useToastFromState(state)

  useEffect(() => {
    if (state.success) {
      setSelectedFiles([])
      router.refresh()
    }
  }, [router, setSelectedFiles, state.success])

  if (!viewerState.isSignedIn) {
    return (
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle>Cuéntanos tu experiencia en {cafeName}</CardTitle>
          <CardDescription>
            Inicia sesión para escribir una reseña de tu experiencia
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button nativeButton={false} render={<Link href="/sign-in" />}>
            Iniciar sesión
          </Button>
        </CardContent>
      </Card>
    )
  }

  const lastUpdatedAt = viewerState.ownReview?.lastSubmittedAt

  return (
    <Card className="rounded-lg">
      <CardHeader>
        <CardTitle>Cuéntanos tu experiencia en {cafeName}</CardTitle>
        <CardDescription>
          Ayudanos a mejorar la experiencia dejando una reseña honesta de tu
          visita
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-4">
          <input name="cafeId" type="hidden" value={cafeId} />
          <input name="rating" type="hidden" value={rating} />
          {ownStatus ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isReviewApproved ? "default" : "secondary"}>
                {statusLabel(ownStatus)}
              </Badge>
              {viewerState.nextReviewAt && (
                <span className="text-sm text-muted-foreground">
                  Puedes editar nuevamente{" "}
                  {formatDate(viewerState.nextReviewAt)}.
                </span>
              )}
            </div>
          ) : null}
          {lastUpdatedAt ? (
            <span className="text-xs text-muted-foreground">
              Actualizado {timeAgo(lastUpdatedAt)}
            </span>
          ) : null}
          <div className="grid gap-2">
            <p className="text-sm font-medium">Rating</p>
            <p className="text-sm text-muted-foreground">
              ¿Cómo calificarías tu experiencia?
            </p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  aria-label={`${value} estrellas`}
                  className={cn(
                    "rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50",
                    { "cursor-not-allowed": isReviewApproved }
                  )}
                  disabled={disabled || isReviewApproved}
                  key={value}
                  onClick={() => setRating(value)}
                  type="button"
                >
                  <StarIcon
                    className={cn(
                      "size-6",
                      value <= rating && "fill-current text-amber-500"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            Reseña
            <span className="text-xs leading-5 font-normal text-muted-foreground">
              Algunas cosas que podrías considerar en tu review (comida,
              servicio y ambiente)
            </span>
            <textarea
              className="min-h-32 rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              minLength={minReviewLength}
              name="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={`Cuéntanos qué probaste, cómo fue el servicio y qué tipo de ambiente encontraste en ${cafeName}.`}
              required
            />
            <span className="text-xs font-normal text-muted-foreground">
              Mínimo {minReviewLength} caracteres.
            </span>
          </label>
          <PhotoUploadFields
            disabled={disabled}
            label="Fotos de tu experiencia"
            maxFiles={maxReviewPhotos}
            maxFileSizeBytes={maxPhotoSizeBytes}
            onFilesChange={setSelectedFiles}
            previewSize="compact"
            selectedFiles={selectedFiles}
            showAltFields={false}
          />
          {viewerState.ownReview?.media.length ? (
            <div className="grid gap-3 rounded-lg border bg-muted/20 p-3">
              <div>
                <p className="text-sm font-medium">Fotos actuales</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Si subes nuevas fotos, reemplazarán estas automáticamente.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {viewerState.ownReview.media.map((media) => (
                  <div
                    className="relative aspect-4/3 overflow-hidden rounded-lg bg-muted"
                    key={media.id}
                  >
                    <Image
                      alt={media.alt}
                      className="object-cover"
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      src={media.url}
                    />
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  disabled={disabled || selectedFiles.length > 0}
                  name="removeExistingPhotos"
                  type="checkbox"
                />
                <TrashIcon className="size-4" />
                Eliminar fotos actuales al guardar
              </label>
            </div>
          ) : null}
          <Button
            className="w-fit"
            disabled={disabled || rating === 0 || isBodyUnchanged}
            type="submit"
          >
            <SendIcon data-icon="inline-start" />
            {isPending ? "Publicando..." : "Publicar reseña"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function ApprovedReviews({ reviews }: { reviews: CafeReviewViewModel[] }) {
  return (
    <div className="grid gap-3" id="reviews">
      <h3 className="text-base font-medium">Reseñas</h3>
      {reviews.length === 0 ? (
        <Card className="rounded-lg border-dashed">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Todavía no hay reseñas para esta cafetería. Sé el primero en
            compartir tu experiencia!
          </CardContent>
        </Card>
      ) : (
        reviews.map((review) => (
          <Card className="rounded-lg" key={review.id}>
            <CardContent className="grid gap-4 pt-6">
              <div className="flex items-center gap-3">
                <div className="relative size-10 overflow-hidden rounded-full bg-muted">
                  {review.authorImageUrl ? (
                    <Image
                      alt={review.authorName}
                      className="object-cover"
                      fill
                      sizes="40px"
                      src={review.authorImageUrl}
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-sm font-medium text-muted-foreground">
                      {review.authorName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium">
                      {review.authorName}
                    </p>
                    {review.viewerCanSeeStatus ? (
                      <Badge variant="secondary">
                        {reviewStatusLabel(review.status)}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {timeAgo(review.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex gap-1 text-amber-500">
                {[1, 2, 3, 4, 5].map((value) => (
                  <StarIcon
                    className={cn(
                      "size-4",
                      value <= review.rating && "fill-current"
                    )}
                    key={value}
                  />
                ))}
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                {review.body}
              </p>
              {review.media.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {review.media.map((media, index) => (
                    <div
                      className="relative aspect-4/3 w-28 overflow-hidden rounded-lg bg-muted"
                      key={media.id}
                    >
                      <Image
                        alt={`Foto de la review de ${review.authorName} ${index + 1}`}
                        className="object-cover"
                        loading="lazy"
                        fill
                        sizes="112px"
                        src={media.url}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}

function InstagramPostsCarousel({
  cafeInstagram,
  posts,
}: {
  cafeInstagram: string
  posts: InstagramPost[]
}) {
  if (posts.length === 0) return null

  return (
    <Card className="mt-4 overflow-hidden rounded-lg md:mt-auto">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>En Instagram</CardTitle>
          <CardDescription>
            Últimas publicaciones de{" "}
            <span className="font-semibold">{cafeInstagram}</span>
          </CardDescription>
        </div>
        <Button
          className="shrink-0"
          nativeButton={false}
          render={
            <a
              href={instagramUrl(cafeInstagram)}
              target="_blank"
              rel="noreferrer"
            />
          }
          variant="outline"
          size="sm"
        >
          Ver perfil
          <ExternalLinkIcon data-icon="inline-end" />
        </Button>
      </CardHeader>
      <CardContent>
        <Carousel
          className="px-0"
          opts={{
            align: "start",
            dragFree: true,
          }}
        >
          <CarouselContent>
            {posts.map((post) => (
              <CarouselItem
                className="basis-[72%] sm:basis-[42%] lg:basis-[31%]"
                key={post.postUrl}
              >
                <InstagramPostPreview post={post} />
              </CarouselItem>
            ))}
          </CarouselContent>
          {posts.length > 3 ? (
            <>
              <CarouselPrevious className="left-3 bg-background/95 shadow-sm" />
              <CarouselNext className="right-3 bg-background/95 shadow-sm" />
            </>
          ) : null}
        </Carousel>
      </CardContent>
    </Card>
  )
}

function InstagramPostPreview({ post }: { post: InstagramPost }) {
  if (post.type === "video") {
    return <InstagramVideoPreview post={post} />
  }

  return (
    <a
      aria-label="Abrir publicación en Instagram"
      className="group relative block aspect-4/5 overflow-hidden rounded-lg border bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      href={post.postUrl}
      target="_blank"
      rel="noreferrer"
    >
      <Image
        alt="Publicación de Instagram"
        className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        fill
        loading="lazy"
        sizes="(min-width: 1024px) 220px, (min-width: 640px) 42vw, 72vw"
        src={post.url}
      />
      <span className="absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
      <span className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-background/95 text-foreground shadow-sm">
        <ExternalLinkIcon className="size-4" />
      </span>
    </a>
  )
}

function InstagramVideoPreview({ post }: { post: InstagramPost }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  async function togglePlayback() {
    const video = videoRef.current

    if (!video) {
      return
    }

    if (video.paused) {
      await video.play()
      return
    }

    video.pause()
  }

  return (
    <div className="group/video relative aspect-4/5 overflow-hidden rounded-lg border bg-muted">
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        muted
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        playsInline
        preload="metadata"
        src={post.url}
      />
      <Badge
        variant="outline"
        className="pointer-events-none absolute top-2 left-2 bg-background/95 shadow-sm backdrop-blur dark:bg-transparent"
      >
        <PlayIcon data-icon="inline-start" />
        Reel
      </Badge>
      <button
        aria-label={isPlaying ? "Pausar video" : "Reproducir video"}
        className={cn(
          "absolute top-1/2 left-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-background/95 text-foreground shadow-sm transition-all hover:scale-105 hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          isPlaying &&
            "opacity-0 group-hover/video:opacity-100 focus-visible:opacity-100"
        )}
        onClick={() => void togglePlayback()}
        type="button"
      >
        {isPlaying ? (
          <PauseIcon className="size-5" />
        ) : (
          <PlayIcon className="size-5 translate-x-0.5" />
        )}
      </button>
      <a
        aria-label="Abrir publicación en Instagram"
        className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-background/95 text-foreground shadow-sm transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        href={post.postUrl}
        target="_blank"
        rel="noreferrer"
      >
        <ExternalLinkIcon className="size-4" />
      </a>
    </div>
  )
}

function useToastFromState(state: ReviewActionState) {
  useEffect(() => {
    if (state.error) {
      toast.error(state.error)
    }

    if (state.success) {
      toast.success(state.success)
    }
  }, [state.error, state.success])
}

function statusLabel(status: CafeReviewViewModel["status"]) {
  if (status === "approved") {
    return "Aprobada"
  }

  if (status === "rejected") {
    return "Rechazada"
  }

  return "Pendiente"
}

function reviewStatusLabel(status: CafeReviewViewModel["status"]) {
  if (status === "pending") {
    return "Validando"
  }

  if (status === "rejected") {
    return "No publicada"
  }

  return "Publicada"
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value))
}

function timeAgo(value: string) {
  const now = new Date()
  const date = new Date(value)
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)
  const diffWeeks = Math.floor(diffDays / 7)
  const diffMonths = Math.floor(diffDays / 30)
  const diffYears = Math.floor(diffDays / 365)

  const rtf = new Intl.RelativeTimeFormat("es-CL", { numeric: "auto" })

  if (diffSecs < 60) return rtf.format(-diffSecs, "second")
  if (diffMins < 60) return rtf.format(-diffMins, "minute")
  if (diffHours < 24) return rtf.format(-diffHours, "hour")
  if (diffDays < 7) return rtf.format(-diffDays, "day")
  if (diffWeeks < 4) return rtf.format(-diffWeeks, "week")
  if (diffMonths < 12) return rtf.format(-diffMonths, "month")
  return rtf.format(-diffYears, "year")
}
