"use client"

import {
  deleteEventPhotoAction,
  replaceEventPhotoAction,
  updateEventPhotoAltAction,
  uploadEventPhotoAction,
} from "@/app/dashboard/[workspaceSlug]/eventos/actions"
import type { DraftPhoto } from "@/app/dashboard/[workspaceSlug]/eventos/event-draft"
import { PhotosEditor } from "@/app/dashboard/[workspaceSlug]/fotos/photos-editor"
import { toFormData } from "@/app/dashboard/[workspaceSlug]/fotos/to-form-data"
import type { EventViewModel } from "@/lib/data/events"

export function EventPhotosEditor({ event }: { event: EventViewModel }) {
  return (
    <PhotosEditor
      deleteWarning="Desaparece del evento y no se puede recuperar."
      photos={event.media}
      store={{
        upload: (photo) =>
          uploadEventPhotoAction(toFormData({ eventId: event.id, photo })),
        replace: ({ id }, photo) =>
          replaceEventPhotoAction(toFormData({ photoId: id, photo })),
        setAlt: ({ id }, alt) =>
          updateEventPhotoAltAction(toFormData({ photoId: id, alt })),
        remove: ({ id }) => deleteEventPhotoAction(toFormData({ photoId: id })),
      }}
    />
  )
}

/** Same editor, but the photos wait in the browser until the event exists. */
export function DraftPhotosEditor({
  photos,
  onChange,
}: {
  photos: DraftPhoto[]
  onChange: (update: (photos: DraftPhoto[]) => DraftPhoto[]) => void
}) {
  const update = (change: (photos: DraftPhoto[]) => DraftPhoto[]) => {
    onChange(change)
    return Promise.resolve({})
  }

  return (
    <PhotosEditor
      photos={photos}
      store={{
        upload: (file) =>
          update((current) => [...current, toDraftPhoto(file, "")]),
        replace: (photo, file) => {
          URL.revokeObjectURL(photo.url)
          return update((current) =>
            current.map((item) =>
              item.id === photo.id ? toDraftPhoto(file, item.alt) : item
            )
          )
        },
        setAlt: (photo, alt) =>
          update((current) =>
            current.map((item) =>
              item.id === photo.id ? { ...item, alt } : item
            )
          ),
        remove: (photo) => {
          URL.revokeObjectURL(photo.url)
          return update((current) =>
            current.filter((item) => item.id !== photo.id)
          )
        },
      }}
    />
  )
}

function toDraftPhoto(file: File, alt: string): DraftPhoto {
  const url = URL.createObjectURL(file)
  return { id: url, url, alt, file }
}
