import { StarIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import type { CafeReviewViewModel } from "@/lib/data/reviews"
import { cn } from "@/lib/utils"

const statusLabels: Record<CafeReviewViewModel["status"], string> = {
  approved: "Publicada",
  pending: "Validando",
  rejected: "No publicada",
}

export function CafeReviews({
  reviews,
  cafeSlug,
  hasOwnReview,
}: {
  reviews: CafeReviewViewModel[]
  cafeSlug: string
  hasOwnReview: boolean
}) {
  return (
    <section className="flex flex-col gap-4" id="reviews">
      <h2 className="text-2xl font-medium tracking-tight">Reseñas</h2>
      {reviews.length > 0 ? (
        <ul className="flex flex-col gap-8 py-2">
          {reviews.map((review) => (
            <Review key={review.id} review={review} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          Todavía nadie ha contado cómo le fue acá.
        </p>
      )}
      <Link
        className="w-fit rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        href={`/cafeterias/${cafeSlug}/review`}
      >
        {hasOwnReview ? "Editar mi reseña" : "Escribir una reseña"}
      </Link>
    </section>
  )
}

function Review({ review }: { review: CafeReviewViewModel }) {
  return (
    <li className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-sm font-medium text-muted-foreground">
          {review.authorImageUrl ? (
            <Image
              alt=""
              className="object-cover"
              fill
              sizes="40px"
              src={review.authorImageUrl}
            />
          ) : (
            review.authorName.slice(0, 1).toUpperCase()
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{review.authorName}</span>
            <span className="text-muted-foreground">
              {new Intl.DateTimeFormat("es-CL", {
                month: "long",
                year: "numeric",
                timeZone: "America/Santiago",
              }).format(new Date(review.createdAt))}
            </span>
            {review.viewerCanSeeStatus && (
              <Badge variant="secondary">{statusLabels[review.status]}</Badge>
            )}
          </p>
          <span
            aria-label={`${review.rating} de 5 estrellas`}
            className="flex gap-0.5 text-amber-500"
            role="img"
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <StarIcon
                className={cn(
                  "size-4",
                  value <= review.rating && "fill-current"
                )}
                key={value}
              />
            ))}
          </span>
        </div>
      </div>
      <p className="leading-7 text-pretty wrap-break-word">{review.body}</p>
      {review.media.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.media.map((media, index) => (
            <span
              className="relative aspect-4/3 w-28 overflow-hidden rounded-lg bg-muted"
              key={media.id}
            >
              <Image
                alt={`Foto ${index + 1} de la reseña de ${review.authorName}`}
                className="object-cover"
                fill
                sizes="112px"
                src={media.url}
              />
            </span>
          ))}
        </div>
      )}
    </li>
  )
}
