"use client"

import Link from "next/link"
import { ArrowUpRightIcon, CalendarPlusIcon, Trash2Icon } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import {
  EditableRow,
  RowIcon,
  type EditableRowState,
} from "@/app/dashboard/[workspaceSlug]/editable-row"
import {
  approveWorkspaceEventAction,
  deleteWorkspaceEventAction,
  type EventActionState,
} from "@/app/dashboard/[workspaceSlug]/eventos/actions"
import {
  newEventDraft,
  toEventDraft,
  toPreviewEvent,
  type DraftPhoto,
  type EventDraft,
} from "@/app/dashboard/[workspaceSlug]/eventos/event-draft"
import { EventForm } from "@/app/dashboard/[workspaceSlug]/eventos/event-form"
import { EventCard } from "@/components/event-card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { EventStatus, EventViewModel } from "@/lib/data/events"
import { formatEventHours, getEventDay } from "@/lib/event-time"
import { cn } from "@/lib/utils"

type Permissions = {
  canCreateEvents: boolean
  canEditEvents: boolean
  canPublishEvents: boolean
  canDeleteEvents: boolean
}

const newRow = "nuevo"

/** Same screen as "Mi cafetería": a list where each row opens to be edited. */
export function WorkspaceEventsManager({
  events,
  cafeName,
  addresses,
  workspaceSlug,
  ...permissions
}: Permissions & {
  events: EventViewModel[]
  cafeName: string
  addresses: string[]
  workspaceSlug: string
}) {
  const { canCreateEvents, canPublishEvents } = permissions
  const [openRows, setOpenRows] = useState<string[]>([])
  // Closing a row keeps its draft; canceling or saving discards it.
  const [drafts, setDrafts] = useState<Record<string, EventDraft>>({})
  // Counts discarded drafts, to start over what each form keeps on its own.
  const [discards, setDiscards] = useState<Record<string, number>>({})
  const sections = groupEvents(events)

  function getDraft(id: string) {
    if (drafts[id]) return drafts[id]
    const event = events.find((item) => item.id === id)
    return event ? toEventDraft(event) : newEventDraft(addresses[0] ?? "")
  }

  function setOpen(id: string, isOpen: boolean) {
    setOpenRows((current) => [
      ...current.filter((row) => row !== id),
      ...(isOpen ? [id] : []),
    ])
  }

  function getRowProps(id: string) {
    return {
      draft: getDraft(id),
      formKey: discards[id] ?? 0,
      isOpen: openRows.includes(id),
      onOpenChange: (isOpen: boolean) => setOpen(id, isOpen),
      onDraftChange: (changes: Partial<EventDraft>) =>
        setDrafts((current) => ({
          ...current,
          [id]: { ...(current[id] ?? getDraft(id)), ...changes },
        })),
      onPhotosChange: (update: (photos: DraftPhoto[]) => DraftPhoto[]) =>
        setDrafts((current) => {
          const draft = current[id] ?? getDraft(id)
          return {
            ...current,
            [id]: { ...draft, photos: update(draft.photos) },
          }
        }),
      onClose: () => {
        for (const photo of drafts[id]?.photos ?? []) {
          URL.revokeObjectURL(photo.url)
        }
        setDrafts((current) =>
          Object.fromEntries(
            Object.entries(current).filter(([key]) => key !== id)
          )
        )
        setDiscards((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))
        setOpen(id, false)
        document
          .getElementById(rowElementId(id))
          ?.querySelector("button")
          ?.focus({ preventScroll: true })
      },
    }
  }

  const newRowProps = getRowProps(newRow)
  // The row being edited, or else the next event visitors will see.
  const previewed = events.find(
    (event) =>
      event.id ===
      (openRows.at(-1) ??
        sections.find((section) => section.id === "proximos")?.events[0].id)
  )

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
      <div className="grid min-w-0 grid-cols-1 gap-8">
        {canCreateEvents && (
          <div className="overflow-hidden rounded-xl border bg-card">
            <EditableRow
              add="Una cata, un taller, música en vivo..."
              canEdit
              elementId={rowElementId(newRow)}
              help={
                canPublishEvents
                  ? "Se publica en el feed y avisamos a quienes te tienen en favoritos."
                  : "Un administrador del local lo revisa antes de que se publique."
              }
              isOpen={newRowProps.isOpen}
              label="Nuevo evento"
              leading={<RowIcon icon={CalendarPlusIcon} />}
              onOpenChange={newRowProps.onOpenChange}
              summary=""
            >
              <EventForm
                addresses={addresses}
                draft={newRowProps.draft}
                isOpen={newRowProps.isOpen}
                key={newRowProps.formKey}
                onChange={newRowProps.onDraftChange}
                onClose={newRowProps.onClose}
                onPhotosChange={newRowProps.onPhotosChange}
                submitLabel={
                  canPublishEvents ? "Publicar evento" : "Enviar a revisión"
                }
                workspaceSlug={workspaceSlug}
              />
            </EditableRow>
          </div>
        )}

        {events.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aún no tienes eventos. Los que publiques aparecen aquí para
            cambiarlos cuando quieras.
          </p>
        )}

        {sections.map((section) => (
          <section className="grid grid-cols-1 gap-2" key={section.id}>
            <h2 className="text-sm font-medium text-muted-foreground">
              {section.title}
            </h2>
            <div className="divide-y overflow-hidden rounded-xl border bg-card">
              {section.events.map((event) => (
                <EventRow
                  addresses={addresses}
                  event={event}
                  key={event.id}
                  workspaceSlug={workspaceSlug}
                  {...permissions}
                  {...getRowProps(event.id)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <aside className="grid gap-3 max-lg:max-w-sm lg:sticky lg:top-6">
        <h2 className="text-sm font-medium text-muted-foreground">
          Así se ve en el feed
        </h2>
        <div inert>
          <EventCard
            event={toPreviewEvent(
              getDraft(previewed?.id ?? newRow),
              cafeName,
              previewed
            )}
          />
        </div>
      </aside>
    </div>
  )
}

const statusLabels: Partial<Record<EventStatus, string>> = {
  draft: "Borrador",
  rejected: "Rechazado",
  cancelled: "Cancelado",
}

function EventRow({
  event,
  draft,
  formKey,
  addresses,
  workspaceSlug,
  canEditEvents,
  canPublishEvents,
  canDeleteEvents,
  isOpen,
  onOpenChange,
  onDraftChange,
  onPhotosChange,
  onClose,
}: Permissions &
  EditableRowState & {
    event: EventViewModel
    draft: EventDraft
    formKey: number
    addresses: string[]
    workspaceSlug: string
    onDraftChange: (changes: Partial<EventDraft>) => void
    onPhotosChange: (update: (photos: DraftPhoto[]) => DraftPhoto[]) => void
    onClose: () => void
  }) {
  const [isPending, startTransition] = useTransition()
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const { day, month } = getEventDay(event.startsAt)

  function run(
    action: (
      previousState: EventActionState,
      formData: FormData
    ) => Promise<EventActionState>
  ) {
    startTransition(async () => {
      const formData = new FormData()
      formData.set("eventId", event.id)
      const result: EventActionState = await action({}, formData).catch(() => ({
        error: "No pudimos hacer el cambio. Inténtalo de nuevo.",
      }))
      if (result.error) toast.error(result.error)
      if (result.success) toast.success(result.success)
    })
  }

  return (
    <>
      <EditableRow
        canEdit={canEditEvents}
        elementId={rowElementId(event.id)}
        footer={
          event.status === "pending_review" && (
            <div className="px-4 pb-4 text-sm text-muted-foreground sm:pl-19">
              {canPublishEvents ? (
                <Button
                  className="h-9 px-3.5"
                  disabled={isPending}
                  onClick={() => run(approveWorkspaceEventAction)}
                >
                  Aprobar y publicar
                </Button>
              ) : (
                "Falta que un administrador del local lo apruebe."
              )}
            </div>
          )
        }
        isOpen={isOpen}
        label={event.title}
        leading={
          <span
            className={cn(
              "flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted leading-none tabular-nums",
              event.isFinished && "text-muted-foreground"
            )}
          >
            <span className="text-lg font-medium">{day}</span>
            <span className="mt-0.5 text-xs">{month}</span>
          </span>
        }
        onOpenChange={onOpenChange}
        panelClassName="sm:pl-19"
        summary={[
          statusLabels[event.status],
          formatEventHours(event.startsAt, event.endsAt),
          event.address,
        ]
          .filter(Boolean)
          .join(" · ")}
      >
        <EventForm
          actions={
            <>
              {event.status === "published" && (
                <Button
                  className="h-9"
                  nativeButton={false}
                  render={<Link href={`/eventos/${event.slug}`} />}
                  variant="ghost"
                >
                  Ver evento
                  <ArrowUpRightIcon data-icon="inline-end" />
                </Button>
              )}
              {canDeleteEvents && (
                <Button
                  aria-label={`Eliminar ${event.title}`}
                  className="size-9"
                  disabled={isPending}
                  onClick={() => setIsConfirmingDelete(true)}
                  size="icon"
                  title="Eliminar"
                  type="button"
                  variant="ghost"
                >
                  <Trash2Icon />
                </Button>
              )}
            </>
          }
          addresses={addresses}
          draft={draft}
          event={event}
          isOpen={isOpen}
          key={formKey}
          onChange={onDraftChange}
          onClose={onClose}
          onPhotosChange={onPhotosChange}
          submitLabel="Guardar"
          workspaceSlug={workspaceSlug}
        />
      </EditableRow>

      <Dialog onOpenChange={setIsConfirmingDelete} open={isConfirmingDelete}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>¿Eliminar “{event.title}”?</DialogTitle>
            <DialogDescription>
              Se borra con sus fotos y comentarios, y no se puede recuperar.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button className="h-9" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              className="h-9"
              onClick={() => {
                setIsConfirmingDelete(false)
                run(deleteWorkspaceEventAction)
              }}
              variant="destructive"
            >
              Eliminar evento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function rowElementId(id: string) {
  return `evento-${id}`
}

/** Arrives with the latest first; upcoming ones read better the other way. */
function groupEvents(events: EventViewModel[]) {
  const isPublished = (event: EventViewModel) => event.status === "published"

  return [
    {
      id: "pendientes",
      title: "Por aprobar",
      events: events.filter((event) => event.status === "pending_review"),
    },
    {
      id: "proximos",
      title: "Próximos",
      events: events
        .filter((event) => isPublished(event) && !event.isFinished)
        .reverse(),
    },
    {
      id: "ocultos",
      title: "No publicados",
      events: events.filter((event) => event.status in statusLabels),
    },
    {
      id: "anteriores",
      title: "Anteriores",
      events: events.filter((event) => isPublished(event) && event.isFinished),
    },
  ].filter((section) => section.events.length > 0)
}
