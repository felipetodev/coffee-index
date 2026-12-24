"use client"

import { ArrowUpRightIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import {
  findKnown,
  type Draft,
  type KnownCafe,
} from "@/app/anade-tu-local/cafe-draft"
import { bigInput } from "@/app/anade-tu-local/fields"
import type { DraftFieldProps } from "@/app/anade-tu-local/use-cafe-draft"
import { normalizeSocialHandle } from "@/lib/social-links"
import { cn } from "@/lib/utils"
import noPhotoImage from "@/public/cafe-no-photo.webp"

/** Takes "@cafe", "cafe" or the whole link, and leaves just the user. */
export function InstagramInput({
  draft,
  update,
  id,
  errorId,
  isInvalid,
  className,
}: DraftFieldProps & {
  id?: string
  errorId?: string
  isInvalid?: boolean
  className?: string
}) {
  return (
    <span className="relative block">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg text-muted-foreground"
      >
        @
      </span>
      <input
        aria-describedby={errorId}
        aria-invalid={isInvalid}
        aria-label={id ? undefined : "Instagram"}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        className={cn(bigInput, "pl-9", className)}
        data-field="instagram"
        id={id}
        onChange={({ target: { value } }) =>
          update({
            instagram: /[/@]/.test(value)
              ? normalizeSocialHandle(
                  /^(www\.)?instagram\./i.test(value)
                    ? `https://${value}`
                    : value
                )
              : value.trim(),
          })
        }
        placeholder="tucafe"
        spellCheck={false}
        value={draft.instagram}
      />
    </span>
  )
}

/** Tells them right away, instead of after filling in everything. */
export function AlreadyListed({
  draft,
  known,
}: {
  draft: Draft
  known: KnownCafe[]
}) {
  const cafe = findKnown(draft.instagram, known)
  if (!cafe) return null
  return (
    <div
      className="flex items-center gap-4 rounded-2xl bg-muted p-3 duration-200 ease-out motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1"
      role="status"
    >
      <Image
        alt=""
        className="size-18 shrink-0 rounded-xl object-cover"
        height={144}
        src={cafe.photo ?? noPhotoImage}
        width={144}
      />
      <div className="grid min-w-0 gap-1 text-sm">
        <p className="text-base font-medium">{cafe.name} ya está publicado</p>
        <p className="text-muted-foreground">
          {cafe.claimHref
            ? "Si es tuyo, no lo agregues de nuevo: pide administrarlo."
            : "Ya tiene un dueño verificado."}
        </p>
        <p className="flex flex-wrap gap-x-4 font-medium">
          {cafe.claimHref && (
            <Link
              className="flex h-8 items-center underline underline-offset-4"
              href={cafe.claimHref}
            >
              Es mío
            </Link>
          )}
          <Link
            className="flex h-8 items-center gap-1 underline-offset-4 hover:underline"
            href={`/cafeterias/${cafe.slug}`}
          >
            Ver ficha
            <ArrowUpRightIcon className="size-4" />
          </Link>
        </p>
      </div>
    </div>
  )
}
