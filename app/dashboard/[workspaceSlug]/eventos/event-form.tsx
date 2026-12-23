"use client"

import { PlusIcon } from "lucide-react"
import {
  startTransition,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react"
import { toast } from "sonner"

import {
  createWorkspaceEventAction,
  updateWorkspaceEventAction,
  uploadEventPhotoAction,
  type EventActionState,
} from "@/app/dashboard/[workspaceSlug]/eventos/actions"
import {
  toEventDraft,
  toEventFormData,
  validateEventDraft,
  type DraftPhoto,
  type EventDraft,
} from "@/app/dashboard/[workspaceSlug]/eventos/event-draft"
import {
  DraftPhotosEditor,
  EventPhotosEditor,
} from "@/app/dashboard/[workspaceSlug]/eventos/event-photos-editor"
import {
  Field,
  TimeSelect,
  WordsInput,
  inputClassName,
  textareaClassName,
} from "@/app/dashboard/[workspaceSlug]/form-fields"
import { toFormData } from "@/app/dashboard/[workspaceSlug]/fotos/to-form-data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { EventViewModel } from "@/lib/data/events"
import { toEventLocal } from "@/lib/event-time"
import { cn } from "@/lib/utils"

/** Creates an event, or edits the one given. */
export function EventForm({
  draft,
  event,
  addresses,
  workspaceSlug,
  submitLabel,
  isOpen,
  onChange,
  onPhotosChange,
  onClose,
  actions,
}: {
  draft: EventDraft
  event?: EventViewModel
  /** The cafe's own addresses, as suggestions. */
  addresses: string[]
  workspaceSlug: string
  submitLabel: string
  isOpen: boolean
  onChange: (changes: Partial<EventDraft>) => void
  onPhotosChange: (update: (photos: DraftPhoto[]) => DraftPhoto[]) => void
  /** Discards the draft and closes the row. */
  onClose: () => void
  actions?: ReactNode
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const addressListId = useId()
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()
  const [showsExtras, setShowsExtras] = useState(
    Boolean(draft.subtitle || draft.externalUrl || draft.tags.length > 0)
  )
  const isDirty =
    !event || JSON.stringify(draft) !== JSON.stringify(toEventDraft(event))

  useEffect(() => {
    // On touch devices focusing would open the keyboard over the editor.
    if (!isOpen || !window.matchMedia("(pointer: fine)").matches) return
    formRef.current?.querySelector("input")?.focus({ preventScroll: true })
  }, [isOpen])

  function change(changes: Partial<EventDraft>) {
    setError(null)
    onChange(changes)
  }

  function save() {
    const problem = validateEventDraft(draft)
    setError(problem)
    if (problem) return
    if (!isDirty) {
      onClose()
      return
    }

    startSaving(async () => {
      const result = await submitEvent(draft, workspaceSlug, event?.id)
      if (result.error) {
        setError(result.error)
        return
      }
      if (result.eventId) {
        const pending = await uploadPhotos(result.eventId, draft.photos)
        if (pending > 0) {
          toast.error(
            `El evento quedó creado, pero faltó subir ${pending === 1 ? "una foto" : `${pending} fotos`}. Ábrelo en la lista para agregarlas.`
          )
          onClose()
          return
        }
      }
      toast.success(
        result.success,
        event && {
          action: {
            label: "Deshacer",
            onClick: () =>
              startTransition(async () => {
                const undo = await submitEvent(
                  toEventDraft(event),
                  workspaceSlug,
                  event.id
                )
                if (undo.error) toast.error(undo.error)
                else toast.success("Volvió a como estaba.")
              }),
          },
        }
      )
      onClose()
    })
  }

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(submitEvent) => {
        submitEvent.preventDefault()
        if (!isSaving) save()
      }}
      ref={formRef}
    >
      <Field label="Nombre">
        <Input
          className={inputClassName}
          maxLength={120}
          onChange={(input) => change({ title: input.target.value })}
          placeholder="Cata de cafés de Colombia"
          value={draft.title}
        />
      </Field>

      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <DateTimeField
          date={draft.startDate}
          label="Empieza"
          min={event ? undefined : toEventLocal(new Date()).slice(0, 10)}
          onDateChange={(startDate) =>
            change({
              startDate,
              // Most events end the same day.
              endDate:
                !draft.endDate ||
                draft.endDate === draft.startDate ||
                draft.endDate < startDate
                  ? startDate
                  : draft.endDate,
            })
          }
          onTimeChange={(startTime) => change({ startTime })}
          time={draft.startTime}
        />
        <DateTimeField
          date={draft.endDate}
          label="Termina"
          min={draft.startDate || undefined}
          onDateChange={(endDate) => change({ endDate })}
          onTimeChange={(endTime) => change({ endTime })}
          time={draft.endTime}
        />
      </div>

      <Field label="Dónde">
        <Input
          className={inputClassName}
          list={addressListId}
          maxLength={220}
          onChange={(input) => change({ address: input.target.value })}
          placeholder="Av. Italia 1234, local 2"
          value={draft.address}
        />
        <datalist id={addressListId}>
          {addresses.map((address) => (
            <option key={address} value={address} />
          ))}
        </datalist>
      </Field>

      <Field label="Descripción">
        <textarea
          className={cn(
            textareaClassName,
            "field-sizing-content min-h-28 font-normal"
          )}
          maxLength={6000}
          onChange={(input) => change({ description: input.target.value })}
          placeholder="Qué incluye, cuánto cuesta y cuántos cupos hay."
          value={draft.description}
        />
      </Field>

      <div className="grid gap-1.5">
        <p className="text-sm font-medium">Fotos</p>
        <p className="mb-1 text-sm text-muted-foreground">
          La primera es la portada en el feed.
          {event && " Se guardan apenas las eliges."}
        </p>
        {event ? (
          <EventPhotosEditor event={event} />
        ) : (
          <DraftPhotosEditor onChange={onPhotosChange} photos={draft.photos} />
        )}
      </div>

      {showsExtras ? (
        <>
          <Field label="Frase corta (opcional)">
            <Input
              className={inputClassName}
              maxLength={160}
              onChange={(input) => change({ subtitle: input.target.value })}
              placeholder="Una noche de espresso martinis"
              value={draft.subtitle}
            />
          </Field>
          <Field
            hint="Entradas, inscripción o más información."
            label="Link (opcional)"
          >
            <Input
              className={inputClassName}
              inputMode="url"
              onChange={(input) => change({ externalUrl: input.target.value })}
              placeholder="tucafe.cl/entradas"
              value={draft.externalUrl}
            />
          </Field>
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">Etiquetas (opcional)</p>
            <WordsInput
              label="Etiqueta"
              onChange={(tags) => change({ tags })}
              placeholder="Ej: Cata, Música, Brunch"
              words={draft.tags}
            />
          </div>
        </>
      ) : (
        <Button
          className="w-fit"
          onClick={() => setShowsExtras(true)}
          size="sm"
          type="button"
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          Frase corta, link o etiquetas
        </Button>
      )}

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button className="h-9 px-3.5" disabled={isSaving} type="submit">
          {isSaving ? "Guardando..." : submitLabel}
        </Button>
        <Button
          className="h-9 px-3.5"
          disabled={isSaving}
          onClick={() => {
            setError(null)
            onClose()
          }}
          type="button"
          variant="ghost"
        >
          Cancelar
        </Button>
        {actions && <div className="ml-auto flex gap-2">{actions}</div>}
      </div>
    </form>
  )
}

function DateTimeField({
  label,
  date,
  time,
  min,
  onDateChange,
  onTimeChange,
}: {
  label: string
  date: string
  time: string
  min?: string
  onDateChange: (date: string) => void
  onTimeChange: (time: string) => void
}) {
  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-1.5">
        <Input
          aria-label={`${label}, día`}
          className={cn(inputClassName, "w-40")}
          min={min}
          onChange={(input) => onDateChange(input.target.value)}
          type="date"
          value={date}
        />
        <TimeSelect
          label={`${label}, hora`}
          onChange={onTimeChange}
          value={time}
        />
      </div>
    </div>
  )
}

/** One request per photo, to stay under the size limit. Returns how many failed. */
async function uploadPhotos(eventId: string, photos: DraftPhoto[]) {
  let failed = 0
  for (const { file, alt } of photos) {
    const result = await uploadEventPhotoAction(
      toFormData({ eventId, photo: file, alt })
    ).catch(() => ({ error: "Sin conexión" }))
    if (result.error) failed += 1
  }
  return failed
}

async function submitEvent(
  draft: EventDraft,
  workspaceSlug: string,
  eventId?: string
): Promise<EventActionState> {
  const action = eventId
    ? updateWorkspaceEventAction
    : createWorkspaceEventAction
  try {
    return await action({}, toEventFormData(draft, { workspaceSlug, eventId }))
  } catch {
    return {
      error: "No pudimos guardar. Revisa tu conexión e inténtalo de nuevo.",
    }
  }
}
