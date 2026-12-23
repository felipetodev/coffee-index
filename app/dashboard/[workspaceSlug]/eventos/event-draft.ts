import type { EditablePhoto } from "@/app/dashboard/[workspaceSlug]/fotos/photos-editor"
import type { EventViewModel } from "@/lib/data/events"
import { fromEventLocal, toEventLocal } from "@/lib/event-time"
import { isLink, withProtocol } from "@/lib/links"

/** Picked for an event that does not exist yet. */
export type DraftPhoto = EditablePhoto & { file: File }

export type EventDraft = {
  title: string
  subtitle: string
  description: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  address: string
  externalUrl: string
  tags: string[]
  /** Only for new events; the rest save their photos right away. */
  photos: DraftPhoto[]
}

export function newEventDraft(address: string): EventDraft {
  return {
    title: "",
    subtitle: "",
    description: "",
    startDate: "",
    startTime: "19:00",
    endDate: "",
    endTime: "21:00",
    address,
    externalUrl: "",
    tags: [],
    photos: [],
  }
}

export function toEventDraft(event: EventViewModel): EventDraft {
  const [startDate, startTime] = toEventLocal(new Date(event.startsAt)).split(
    "T"
  )
  const [endDate, endTime] = toEventLocal(new Date(event.endsAt)).split("T")

  return {
    title: event.title,
    subtitle: event.subtitle ?? "",
    description: event.description,
    startDate,
    startTime,
    endDate,
    endTime,
    address: event.address,
    externalUrl: event.externalUrl ?? "",
    tags: event.tags,
    photos: [],
  }
}

/** Returns what is wrong, or null when it can be saved. */
export function validateEventDraft(draft: EventDraft) {
  const starts = fromEventLocal(startsAt(draft))
  const ends = fromEventLocal(endsAt(draft))

  if (draft.title.trim().length < 2) return "Ponle un nombre al evento."
  if (!starts) return "Elige el día en que empieza."
  if (!ends) return "Elige el día en que termina."
  if (ends <= starts) {
    return "Termina antes de empezar. Si termina de madrugada, elige el día siguiente."
  }
  if (draft.address.trim().length < 3) return "Escribe dónde es."
  if (draft.description.trim().length < 10) {
    return "Cuenta un poco más en la descripción."
  }
  if (!isLink(draft.externalUrl)) {
    return "Revisa el link, por ejemplo: tucafe.cl/entradas"
  }
  return null
}

export function toEventFormData(
  draft: EventDraft,
  target: { workspaceSlug: string; eventId?: string }
) {
  const formData = new FormData()
  if (target.eventId) formData.set("eventId", target.eventId)
  formData.set("workspaceSlug", target.workspaceSlug)
  formData.set("title", draft.title)
  formData.set("subtitle", draft.subtitle)
  formData.set("description", draft.description)
  formData.set("startsAt", startsAt(draft))
  formData.set("endsAt", endsAt(draft))
  formData.set("address", draft.address)
  formData.set("externalUrl", withProtocol(draft.externalUrl))
  for (const tag of draft.tags) formData.append("tags", tag)
  return formData
}

/** The event as the feed would show it with these changes. */
export function toPreviewEvent(
  draft: EventDraft,
  cafeName: string,
  event?: EventViewModel
): EventViewModel {
  const starts = fromEventLocal(startsAt(draft))
  const ends = fromEventLocal(endsAt(draft))

  return {
    id: "",
    workspaceId: "",
    workspaceSlug: "",
    cafeId: "",
    cafeSlug: "",
    slug: "",
    lat: null,
    lng: null,
    status: "draft",
    createdAt: "",
    publishedAt: null,
    isFinished: false,
    comments: [],
    ...event,
    cafeName,
    title: draft.title || "Nombre de tu evento",
    subtitle: draft.subtitle,
    description: draft.description || "Acá se lee tu descripción.",
    startsAt: starts && ends ? starts.toISOString() : "",
    endsAt: starts && ends ? ends.toISOString() : "",
    address: draft.address,
    externalUrl: draft.externalUrl,
    tags: draft.tags,
    media:
      event?.media ??
      draft.photos.map((photo, index) => ({ ...photo, sortOrder: index })),
  }
}

function startsAt(draft: EventDraft) {
  return `${draft.startDate}T${draft.startTime}`
}

function endsAt(draft: EventDraft) {
  return `${draft.endDate}T${draft.endTime}`
}
