"use client"

import { useEffect, useState, useTransition } from "react"
import { toast } from "sonner"

import { submitCafeAction } from "@/app/anade-tu-local/actions"
import {
  findKnown,
  getHoursText,
  getProblems,
  type Draft,
  type KnownCafe,
  type RequiredField,
} from "@/app/anade-tu-local/cafe-draft"
import { FeaturesPicker } from "@/app/anade-tu-local/features-picker"
import { FieldError, TextButton } from "@/app/anade-tu-local/fields"
import { HoursPicker } from "@/app/anade-tu-local/hours-picker"
import {
  AlreadyListed,
  InstagramInput,
} from "@/app/anade-tu-local/instagram-field"
import { NewCafeCover } from "@/app/anade-tu-local/new-cafe-cover"
import { PhotoInput, type DraftPhoto } from "@/app/anade-tu-local/photo-input"
import { PlaceFields } from "@/app/anade-tu-local/place-fields"
import { loadPhoto, savePhoto } from "@/app/anade-tu-local/saved-photo"
import { SendButton } from "@/app/anade-tu-local/send-button"
import { SentCafe } from "@/app/anade-tu-local/sent-cafe"
import {
  useCafeDraft,
  type DraftFieldProps,
} from "@/app/anade-tu-local/use-cafe-draft"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** In the order they appear on the page. */
const requiredFields: [RequiredField, string][] = [
  ["name", "Nombre"],
  ["address", "Dirección"],
  ["commune", "Comuna"],
  ["instagram", "Instagram"],
]

/** Dashed while it waits to be filled in; then it reads as the page itself. */
const inPlace =
  "field-sizing-content resize-none overflow-hidden rounded-2xl border border-dashed bg-transparent transition-[border-color,background-color] duration-150 ease-out outline-none not-placeholder-shown:border-transparent focus-visible:border-solid"

/** The cafe page itself, blank: every piece is written where it will be read. */
export function NewCafe({ known }: { known: KnownCafe[] }) {
  const { draft, update, reset } = useCafeDraft()
  const [photo, setPhoto] = useState<DraftPhoto | null>(null)
  const [sent, setSent] = useState<Draft | null>(null)
  const [hasTried, setHasTried] = useState(false)
  const [isSending, startSending] = useTransition()
  const problems = getProblems(draft, known)
  const errors = hasTried ? problems : {}
  const missing = requiredFields.filter(([field]) => problems[field])

  useEffect(() => {
    let isGone = false
    void loadPhoto().then((file) => {
      if (!file || isGone) return
      // Unless they were quicker and already picked another one.
      setPhoto((current) => current ?? { file, url: URL.createObjectURL(file) })
    })
    return () => {
      isGone = true
    }
  }, [])

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url)
  }, [photo])

  function send() {
    if (missing.length > 0) {
      setHasTried(true)
      focusField(missing[0][0])
      return
    }

    startSending(async () => {
      const error = await submitDraft(draft, photo)
      if (error) {
        toast.error(error)
        return
      }
      setSent(draft)
      reset()
      void savePhoto(null)
      window.scrollTo({ top: 0, behavior: "instant" })
    })
  }

  return (
    <main className="min-h-svh bg-background lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <NewCafeCover commune={(sent ?? draft).commune} photoUrl={photo?.url}>
        {sent ? (
          <p className="text-5xl leading-[0.95] font-medium tracking-tighter text-balance wrap-break-word xl:text-7xl">
            {sent.name}
          </p>
        ) : (
          <>
            <PhotoInput
              hasPhoto={photo !== null}
              onChange={(next) => {
                setPhoto(next)
                void savePhoto(next.file)
              }}
            />
            <NameInput draft={draft} error={errors.name} update={update} />
          </>
        )}
      </NewCafeCover>

      <div className="relative z-10 -mt-7 rounded-t-3xl bg-background lg:mt-0 lg:rounded-none">
        <div className="mx-auto flex max-w-2xl flex-col gap-14 px-5 pt-8 pb-16 sm:px-8 lg:pt-24">
          {sent ? (
            <SentCafe
              draft={sent}
              onRestart={() => {
                setSent(null)
                setPhoto(null)
                setHasTried(false)
                window.scrollTo({ top: 0, behavior: "instant" })
              }}
            />
          ) : (
            <>
              <div className="grid gap-2">
                <h1 className="text-lg font-medium">Esta va a ser tu página</h1>
                <p className="text-muted-foreground">
                  Escribe directamente sobre ella. Solo el nombre, la dirección
                  y el Instagram son obligatorios.
                </p>
              </div>
              <Hours draft={draft} update={update} />
              <textarea
                aria-label="Descripción"
                className={cn(
                  inPlace,
                  "-mx-4 min-h-28 border-foreground/30 px-4 py-3 text-xl leading-relaxed placeholder:text-muted-foreground not-placeholder-shown:hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                )}
                onChange={(event) =>
                  update({ description: event.target.value })
                }
                placeholder="Cuenta qué lo hace especial: qué sirven, cómo es el lugar y por qué volver."
                value={draft.description}
              />
              <section className="grid gap-5">
                <div className="grid gap-1.5">
                  <h2 className="text-2xl font-medium tracking-tight">
                    ¿Qué tiene tu café?
                  </h2>
                  <p className="text-muted-foreground">
                    Elige o escribe lo que quieras. Con eso te encuentran al
                    buscar.
                  </p>
                </div>
                <FeaturesPicker draft={draft} update={update} />
              </section>
              <section className="grid gap-5">
                <h2 className="text-2xl font-medium tracking-tight">
                  Dónde está
                </h2>
                <PlaceFields
                  addressError={errors.address}
                  communeError={errors.commune}
                  draft={draft}
                  update={update}
                />
              </section>
              <section className="grid gap-4">
                <h2 className="text-2xl font-medium tracking-tight">
                  Instagram
                </h2>
                <InstagramInput
                  draft={draft}
                  errorId="instagram-error"
                  isInvalid={Boolean(errors.instagram)}
                  update={update}
                />
                <FieldError id="instagram-error">
                  {/* A cafe that's already listed gets its own card below. */}
                  {findKnown(draft.instagram, known)
                    ? undefined
                    : errors.instagram}
                </FieldError>
                <AlreadyListed draft={draft} known={known} />
              </section>
            </>
          )}
        </div>

        {!sent && (
          <div className="pointer-events-none sticky bottom-4 z-20 flex justify-center px-4 pb-2">
            <div className="pointer-events-auto flex max-w-full items-center gap-4 rounded-full bg-background p-1.5 pl-5 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_10px_28px_-8px_rgb(0_0_0/0.35)] ring-1 ring-foreground/10 dark:bg-popover">
              <p aria-live="polite" className="min-w-0 truncate text-sm">
                {missing.length === 0 ? (
                  "Listo para enviar"
                ) : (
                  <button
                    className="max-w-full truncate rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    onClick={() => focusField(missing[0][0])}
                    type="button"
                  >
                    <span className="text-muted-foreground">Falta: </span>
                    {missing[0][1]}
                    {missing.length > 1 && ` y ${missing.length - 1} más`}
                  </button>
                )}
              </p>
              <SendButton
                isReady={missing.length === 0}
                isSending={isSending}
                onSend={send}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function NameInput({
  draft,
  update,
  error,
}: DraftFieldProps & { error?: string }) {
  return (
    <>
      <textarea
        aria-describedby="name-error"
        aria-invalid={Boolean(error)}
        aria-label="Nombre de tu café"
        className={cn(
          inPlace,
          "-ml-3 w-[calc(100%+1.5rem)] border-white/50 px-3 py-2 text-5xl leading-[0.95] font-medium tracking-tighter placeholder:text-white/60 not-placeholder-shown:hover:bg-white/10 focus-visible:border-white aria-invalid:border-red-300 xl:text-7xl"
        )}
        data-field="name"
        maxLength={80}
        // A textarea only so long names wrap; it's still one line.
        onChange={(event) =>
          update({ name: event.target.value.replace(/\n/g, " ") })
        }
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault()
        }}
        placeholder="Escribe el nombre"
        rows={1}
        value={draft.name}
      />
      <p className="text-sm text-red-200 empty:hidden" id="name-error">
        {error}
      </p>
    </>
  )
}

function Hours({ draft, update }: DraftFieldProps) {
  const [isEditing, setIsEditing] = useState(false)
  const text = draft.hasHours ? getHoursText(draft) : ""

  if (isEditing) {
    return (
      <section className="grid gap-4">
        <h2 className="text-2xl font-medium tracking-tight">Horario</h2>
        <HoursPicker draft={draft} update={update} />
        <Button
          className="h-11 w-fit rounded-full px-5 text-base"
          onClick={() => {
            update({ hasHours: true })
            setIsEditing(false)
          }}
          type="button"
          variant="secondary"
        >
          Listo
        </Button>
      </section>
    )
  }

  if (!text) {
    return (
      <button
        className="rounded-2xl border border-dashed border-foreground/30 p-4 text-left text-2xl font-medium tracking-tight text-muted-foreground transition-[background-color] duration-150 ease-out outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-4xl"
        onClick={() => setIsEditing(true)}
        type="button"
      >
        ¿Cuándo abres?
      </button>
    )
  }

  return (
    <div className="flex items-start justify-between gap-4">
      <p className="text-2xl leading-snug font-medium tracking-tight whitespace-pre-line tabular-nums">
        {text}
      </p>
      <TextButton onClick={() => setIsEditing(true)}>Cambiar</TextButton>
    </div>
  )
}

/** Returns what went wrong, or null when it was sent. */
async function submitDraft(draft: Draft, photo: DraftPhoto | null) {
  const formData = new FormData()
  formData.set(
    "cafe",
    JSON.stringify({
      name: draft.name,
      instagram: draft.instagram,
      addresses: draft.addresses,
      commune: draft.commune,
      hours: draft.hasHours ? getHoursText(draft) : "",
      features: draft.features,
      description: draft.description,
    })
  )
  if (photo) formData.set("photo", photo.file)

  try {
    const result = await submitCafeAction(formData)
    return result.error ?? null
  } catch {
    return "No pudimos enviarlo. Revisa tu conexión e inténtalo de nuevo."
  }
}

function focusField(field: RequiredField) {
  const element = document.querySelector<HTMLElement>(`[data-field="${field}"]`)
  element?.scrollIntoView({
    block: "center",
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
  })
  element?.focus({ preventScroll: true })
}
