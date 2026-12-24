"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import {
  maxPhotosPerWorkspace,
  maxPhotoSizeBytes,
} from "@/app/dashboard/[workspaceSlug]/fotos/photo-rules"
import { requireCurrentUserId } from "@/lib/auth/platform-admin"
import {
  hasWorkspacePermission,
  requireWorkspacePermission,
  workspacePermissions,
  type WorkspaceAccessContext,
  type WorkspacePermission,
} from "@/lib/auth/workspace-policy"
import { evaluateCafeAchievements } from "@/lib/data/achievements"
import { eventMediaBucket } from "@/lib/data/events"
import { fromEventLocal } from "@/lib/event-time"
import { geocodeAddress } from "@/lib/geocoding"
import { slugify } from "@/lib/slug"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

export type EventActionState = {
  error?: string
  success?: string
  /** The event just created, to upload its photos. */
  eventId?: string
}

type WorkspaceEventContext = WorkspaceAccessContext & { canPublish: boolean }

const allowedImageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
])

const eventSchema = z.object({
  workspaceSlug: z.string().trim().min(1),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().min(10).max(6000),
  startsAt: z.string().trim().min(1),
  endsAt: z.string().trim().min(1),
  address: z.string().trim().min(3).max(220),
  externalUrl: z.union([z.url(), z.literal("")]).optional(),
})

export async function createWorkspaceEventAction(
  _previousState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  try {
    const parsed = eventSchema.safeParse({
      workspaceSlug: formData.get("workspaceSlug"),
      title: formData.get("title"),
      subtitle: formData.get("subtitle"),
      description: formData.get("description"),
      startsAt: formData.get("startsAt"),
      endsAt: formData.get("endsAt"),
      address: formData.get("address"),
      externalUrl: formData.get("externalUrl"),
    })

    if (!parsed.success) {
      return { error: "Revisa los campos del evento antes de publicar." }
    }

    const values = parsed.data
    const startsAt = fromEventLocal(values.startsAt)
    const endsAt = fromEventLocal(values.endsAt)

    if (!startsAt || !endsAt) {
      return { error: "Usa fechas válidas para el evento." }
    }

    if (endsAt.getTime() <= startsAt.getTime()) {
      return { error: "La fecha de término debe ser posterior al inicio." }
    }

    const context = await requireWorkspaceEventCreator(values.workspaceSlug)
    const supabase = requireSupabaseAdmin()
    const tags = uniqueList(formData.getAll("tags"))

    const eventId = randomUUID()
    const slug = await uniqueEventSlug(values.title, eventId)
    const status = context.canPublish ? "published" : "pending_review"
    const now = new Date().toISOString()
    const point = await geocodeAddress(values.address)

    const { error: eventError } = await supabase.from("events").insert({
      id: eventId,
      workspace_id: context.workspaceId,
      slug,
      title: values.title,
      subtitle: emptyToNull(values.subtitle),
      description: values.description,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      address: values.address,
      lat: point?.lat ?? null,
      lng: point?.lng ?? null,
      external_url: emptyToNull(values.externalUrl),
      status,
      published_at: status === "published" ? now : null,
      created_by_clerk_user_id: await requireCurrentUserId(),
    })

    if (eventError) {
      throw new Error(eventError.message)
    }

    try {
      await replaceEventTags(eventId, tags)

      if (status === "published") {
        await createNotificationsForFavoriteUsers({
          cafeId: context.cafeId,
          eventId,
          expiresAt: endsAt.toISOString(),
        })
        await evaluateCafeAchievements(context.cafeId)
      }
    } catch (error) {
      await supabase.from("events").delete().eq("id", eventId)
      throw error
    }

    revalidateEventPaths(context, slug)

    return {
      eventId,
      success:
        status === "published"
          ? "Evento publicado."
          : "Evento enviado a revisión.",
    }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function updateWorkspaceEventAction(
  _previousState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  try {
    const eventId = requireFormValue(formData, "eventId")
    const parsed = eventSchema.safeParse({
      workspaceSlug: formData.get("workspaceSlug"),
      title: formData.get("title"),
      subtitle: formData.get("subtitle"),
      description: formData.get("description"),
      startsAt: formData.get("startsAt"),
      endsAt: formData.get("endsAt"),
      address: formData.get("address"),
      externalUrl: formData.get("externalUrl"),
    })

    if (!parsed.success) {
      return { error: "Revisa los campos del evento antes de guardar." }
    }

    const values = parsed.data
    const startsAt = fromEventLocal(values.startsAt)
    const endsAt = fromEventLocal(values.endsAt)

    if (!startsAt || !endsAt) {
      return { error: "Usa fechas válidas para el evento." }
    }

    if (endsAt.getTime() <= startsAt.getTime()) {
      return { error: "La fecha de término debe ser posterior al inicio." }
    }

    const context = await requireEventEditorByEventId(eventId)
    const tags = uniqueList(formData.getAll("tags"))
    const { data: current } = await requireSupabaseAdmin()
      .from("events")
      .select("slug, status, address, lat, lng")
      .eq("id", eventId)
      .maybeSingle()
    const point =
      current?.address === values.address &&
      current.lat != null &&
      current.lng != null
        ? { lat: current.lat, lng: current.lng }
        : await geocodeAddress(values.address)

    const { error } = await requireSupabaseAdmin()
      .from("events")
      .update({
        title: values.title,
        subtitle: emptyToNull(values.subtitle),
        description: values.description,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        address: values.address,
        lat: point?.lat ?? null,
        lng: point?.lng ?? null,
        external_url: emptyToNull(values.externalUrl),
        updated_at: new Date().toISOString(),
      })
      .eq("id", eventId)

    if (error) {
      throw new Error(error.message)
    }

    await replaceEventTags(eventId, tags)

    if (current?.status === "published") {
      await refreshNotificationsForEvent(eventId, endsAt.toISOString())
    }

    revalidateEventPaths(context, current?.slug)

    return { success: "Evento actualizado." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function deleteWorkspaceEventAction(
  _previousState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  try {
    const eventId = requireFormValue(formData, "eventId")
    const context = await requireEventDeleterByEventId(eventId)
    const supabase = requireSupabaseAdmin()
    const { data: media } = await supabase
      .from("event_media")
      .select("storage_path")
      .eq("event_id", eventId)

    const { error } = await supabase.from("events").delete().eq("id", eventId)

    if (error) {
      throw new Error(error.message)
    }

    await removeEventImages(
      (media ?? [])
        .map((item) => item.storage_path)
        .filter((path): path is string => typeof path === "string")
    )
    revalidateEventPaths(context)

    return { success: "Evento eliminado." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function approveWorkspaceEventAction(
  _previousState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  try {
    const eventId = requireFormValue(formData, "eventId")
    const context = await requireEventManagerByEventId(eventId)
    const supabase = requireSupabaseAdmin()
    const { data: current, error: currentError } = await supabase
      .from("events")
      .select("slug, status, ends_at")
      .eq("id", eventId)
      .maybeSingle()

    if (currentError || !current) {
      throw new Error("Evento no encontrado.")
    }

    if (current.status === "published") {
      return { success: "El evento ya estaba publicado." }
    }

    const { error } = await supabase
      .from("events")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", eventId)

    if (error) {
      throw new Error(error.message)
    }

    await createNotificationsForFavoriteUsers({
      cafeId: context.cafeId,
      eventId,
      expiresAt: current.ends_at,
    })
    await evaluateCafeAchievements(context.cafeId)

    revalidateEventPaths(context, current.slug)

    return { success: "Evento publicado." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function uploadEventPhotoAction(
  formData: FormData
): Promise<EventActionState> {
  try {
    const eventId = requireFormValue(formData, "eventId")
    const file = requireImageFile(formData)
    const context = await requireEventEditorByEventId(eventId)
    const supabase = requireSupabaseAdmin()
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("slug, title, event_media(sort_order)")
      .eq("id", eventId)
      .maybeSingle()

    if (eventError || !event) {
      throw new Error("Evento no encontrado.")
    }

    // The table allows positions 0 to 2, each one only once per event.
    const taken = event.event_media.map((photo) => photo.sort_order)
    const position = Math.max(-1, ...taken) + 1
    const sortOrder =
      position < maxPhotosPerWorkspace
        ? position
        : [...Array(maxPhotosPerWorkspace).keys()].find(
            (slot) => !taken.includes(slot)
          )

    if (sortOrder === undefined) {
      return { error: "Cada evento puede tener un máximo de 3 fotos." }
    }

    const storagePath = await uploadEventImage({
      workspaceSlug: context.workspaceSlug,
      eventSlug: event.slug,
      file,
    })
    const { error } = await supabase.from("event_media").insert({
      event_id: eventId,
      storage_bucket: eventMediaBucket,
      storage_path: storagePath,
      alt: String(formData.get("alt") ?? "").trim() || event.title,
      sort_order: sortOrder,
    })

    if (error) {
      await removeEventImages([storagePath])
      throw new Error(error.message)
    }

    revalidateEventPaths(context, event.slug)

    return { success: "Foto agregada." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function replaceEventPhotoAction(
  formData: FormData
): Promise<EventActionState> {
  try {
    const file = requireImageFile(formData)
    const { photo, eventSlug, context } = await requireEventPhoto(formData)
    const storagePath = await uploadEventImage({
      workspaceSlug: context.workspaceSlug,
      eventSlug,
      file,
    })
    const { error } = await requireSupabaseAdmin()
      .from("event_media")
      .update({ storage_bucket: eventMediaBucket, storage_path: storagePath })
      .eq("id", photo.id)

    if (error) {
      await removeEventImages([storagePath])
      throw new Error(error.message)
    }

    await removeEventImages([photo.storage_path])
    revalidateEventPaths(context, eventSlug)

    return { success: "Foto reemplazada." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function updateEventPhotoAltAction(
  formData: FormData
): Promise<EventActionState> {
  try {
    const alt = requireFormValue(formData, "alt")
    const { photo, eventSlug, context } = await requireEventPhoto(formData)
    const { error } = await requireSupabaseAdmin()
      .from("event_media")
      .update({ alt })
      .eq("id", photo.id)

    if (error) {
      throw new Error(error.message)
    }

    revalidateEventPaths(context, eventSlug)

    return { success: "Descripción de la foto guardada." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

export async function deleteEventPhotoAction(
  formData: FormData
): Promise<EventActionState> {
  try {
    const { photo, eventSlug, context } = await requireEventPhoto(formData)
    const supabase = requireSupabaseAdmin()
    const { error } = await supabase
      .from("event_media")
      .delete()
      .eq("id", photo.id)

    if (error) {
      throw new Error(error.message)
    }

    await removeEventImages([photo.storage_path])
    await closePhotoGap(photo.event_id, photo.sort_order)
    revalidateEventPaths(context, eventSlug)

    return { success: "Foto eliminada." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

/** Moves later photos up, so a new one goes last and not to the cover. */
async function closePhotoGap(eventId: string, position: number) {
  const supabase = requireSupabaseAdmin()
  const { data } = await supabase
    .from("event_media")
    .select("id, sort_order")
    .eq("event_id", eventId)
    .gt("sort_order", position)
    .order("sort_order")

  // In order: each photo moves to the place the previous one just left.
  for (const photo of data ?? []) {
    const { error } = await supabase
      .from("event_media")
      .update({ sort_order: photo.sort_order - 1 })
      .eq("id", photo.id)

    if (error) {
      console.error("Failed to reorder event media:", error.message)
      return
    }
  }
}

/** The photo named in the form, once the user is known to edit its event. */
async function requireEventPhoto(formData: FormData) {
  const { data: photo, error } = await requireSupabaseAdmin()
    .from("event_media")
    .select("id, event_id, storage_path, sort_order, events(slug)")
    .eq("id", requireFormValue(formData, "photoId"))
    .maybeSingle()

  if (error || !photo) {
    throw new Error("Foto no encontrada.")
  }

  return {
    photo,
    eventSlug: firstRelation(photo.events)?.slug ?? "",
    context: await requireEventEditorByEventId(photo.event_id),
  }
}

async function requireWorkspaceEventManager(
  workspaceSlug: string
): Promise<WorkspaceEventContext> {
  return requireWorkspaceEventAccess(
    workspaceSlug,
    workspacePermissions.eventsApprove,
    "No tienes permisos para administrar eventos."
  )
}

async function requireWorkspaceEventDeleter(
  workspaceSlug: string
): Promise<WorkspaceEventContext> {
  return requireWorkspaceEventAccess(
    workspaceSlug,
    workspacePermissions.eventsDelete,
    "No tienes permisos para eliminar eventos."
  )
}

async function requireWorkspaceEventEditor(
  workspaceSlug: string
): Promise<WorkspaceEventContext> {
  return requireWorkspaceEventAccess(
    workspaceSlug,
    workspacePermissions.eventsEdit,
    "No tienes permisos para editar eventos."
  )
}

async function requireWorkspaceEventCreator(
  workspaceSlug: string
): Promise<WorkspaceEventContext> {
  return requireWorkspaceEventAccess(
    workspaceSlug,
    workspacePermissions.eventsCreate,
    "No tienes permisos para crear eventos."
  )
}

async function requireWorkspaceEventAccess(
  workspaceSlug: string,
  permission: WorkspacePermission,
  unauthorizedMessage: string
): Promise<WorkspaceEventContext> {
  const context = await requireWorkspacePermission({
    workspaceSlug,
    permission,
    unauthorizedMessage,
  })

  const canPublish = await hasWorkspaceEventPublishPermission(workspaceSlug)

  return {
    ...context,
    canPublish,
  }
}

async function hasWorkspaceEventPublishPermission(workspaceSlug: string) {
  return hasWorkspacePermission(
    workspaceSlug,
    workspacePermissions.eventsApprove
  )
}

async function requireEventManagerByEventId(
  eventId: string
): Promise<WorkspaceEventContext> {
  return requireEventAccessByEventId(eventId, requireWorkspaceEventManager)
}

async function requireEventDeleterByEventId(
  eventId: string
): Promise<WorkspaceEventContext> {
  return requireEventAccessByEventId(eventId, requireWorkspaceEventDeleter)
}

async function requireEventEditorByEventId(
  eventId: string
): Promise<WorkspaceEventContext> {
  return requireEventAccessByEventId(eventId, requireWorkspaceEventEditor)
}

async function requireEventAccessByEventId(
  eventId: string,
  requireAccess: (workspaceSlug: string) => Promise<WorkspaceEventContext>
): Promise<WorkspaceEventContext> {
  const supabase = requireSupabaseAdmin()
  const { data, error } = await supabase
    .from("events")
    .select("workspaces(slug)")
    .eq("id", eventId)
    .maybeSingle()

  if (error || !data) {
    throw new Error("Evento no encontrado.")
  }

  const workspace = firstRelation(data.workspaces)

  if (!workspace?.slug) {
    throw new Error("No pudimos validar el workspace del evento.")
  }

  return requireAccess(workspace.slug)
}

async function uniqueEventSlug(title: string, eventId: string) {
  const supabase = requireSupabaseAdmin()
  const base = slugify(title) || "evento"
  let candidate = base

  for (let index = 0; index < 5; index += 1) {
    const { data } = await supabase
      .from("events")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle()

    if (!data) {
      return candidate
    }

    candidate = `${base}-${index + 2}`
  }

  return `${base}-${eventId.slice(0, 8)}`
}

async function uploadEventImage({
  workspaceSlug,
  eventSlug,
  file,
}: {
  workspaceSlug: string
  eventSlug: string
  file: File
}) {
  const extension = allowedImageTypes.get(file.type)

  if (!extension) {
    throw new Error("Formato de imagen no permitido.")
  }

  const storagePath = `events/${workspaceSlug}/${eventSlug}/${randomUUID()}.${extension}`
  const { error } = await requireSupabaseAdmin()
    .storage.from(eventMediaBucket)
    .upload(storagePath, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    })

  if (error) {
    throw new Error(`No pudimos subir la imagen: ${error.message}`)
  }

  return storagePath
}

async function replaceEventTags(eventId: string, tags: string[]) {
  const supabase = requireSupabaseAdmin()
  await supabase.from("event_tags").delete().eq("event_id", eventId)

  for (const tag of tags) {
    const slug = slugify(tag)

    if (!slug) {
      continue
    }

    const { error: tagError } = await supabase
      .from("tags")
      .upsert({ slug, name: tag }, { onConflict: "slug" })

    if (tagError) {
      throw new Error(tagError.message)
    }

    const { error } = await supabase
      .from("event_tags")
      .insert({ event_id: eventId, tag_slug: slug })

    if (error) {
      throw new Error(error.message)
    }
  }
}

async function createNotificationsForFavoriteUsers({
  cafeId,
  eventId,
  expiresAt,
}: {
  cafeId: string
  eventId: string
  expiresAt: string
}) {
  const supabase = requireSupabaseAdmin()
  const { data: favorites, error } = await supabase
    .from("cafe_favorites")
    .select("clerk_user_id")
    .eq("cafe_id", cafeId)

  if (error || !favorites?.length) {
    return
  }

  const rows = [...new Set(favorites.map((favorite) => favorite.clerk_user_id))]
    .filter(Boolean)
    .map((userId) => ({
      recipient_clerk_user_id: userId,
      event_id: eventId,
      expires_at: expiresAt,
    }))

  if (rows.length === 0) {
    return
  }

  const { error: notificationError } = await supabase
    .from("event_notifications")
    .upsert(rows, { onConflict: "recipient_clerk_user_id,event_id" })

  if (notificationError) {
    throw new Error(notificationError.message)
  }
}

async function refreshNotificationsForEvent(
  eventId: string,
  expiresAt: string
) {
  const { error } = await requireSupabaseAdmin()
    .from("event_notifications")
    .update({ expires_at: expiresAt })
    .eq("event_id", eventId)

  if (error) {
    throw new Error(error.message)
  }
}

async function removeEventImages(paths: string[]) {
  const uniquePaths = [...new Set(paths.filter(Boolean))]

  if (uniquePaths.length === 0) {
    return
  }

  const { error } = await requireSupabaseAdmin()
    .storage.from(eventMediaBucket)
    .remove(uniquePaths)

  if (error) {
    console.error("Failed to remove event media:", error.message)
  }
}

function requireImageFile(formData: FormData) {
  const file = formData.get("photo")

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Selecciona una imagen.")
  }

  if (!allowedImageTypes.has(file.type)) {
    throw new Error("Solo se permiten imágenes JPG, PNG o WebP.")
  }

  if (file.size > maxPhotoSizeBytes) {
    throw new Error("Cada imagen debe pesar 5 MB o menos.")
  }

  return file
}

function revalidateEventPaths(
  context: WorkspaceEventContext,
  eventSlug?: string
) {
  revalidatePath(`/dashboard/${context.workspaceSlug}/eventos`)
  revalidatePath("/feed")
  revalidatePath("/feed/explorar")

  if (eventSlug) {
    revalidatePath(`/eventos/${eventSlug}`)
  }
}

function requireSupabaseAdmin() {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    throw new Error("Supabase admin no está configurado.")
  }

  return supabase
}

function requireFormValue(formData: FormData, key: string) {
  const value = formData.get(key)

  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Formulario incompleto.")
  }

  return value.trim()
}

function uniqueList(values: FormDataEntryValue[]) {
  const seen = new Set<string>()
  const result: string[] = []

  for (const value of values) {
    if (typeof value !== "string") {
      continue
    }

    const trimmed = value.trim()
    const key = trimmed.toLowerCase()

    if (trimmed && !seen.has(key)) {
      seen.add(key)
      result.push(trimmed)
    }
  }

  return result.slice(0, 8)
}

function emptyToNull(value?: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function readableError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "No pudimos completar la acción."
}
