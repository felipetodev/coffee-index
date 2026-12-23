"use client"

import Image from "next/image"
import {
  ImagePlusIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import {
  maxPhotoSizeBytes,
  maxPhotosPerWorkspace,
  photoTypes,
} from "@/app/dashboard/[workspaceSlug]/fotos/photo-rules"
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
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export type EditablePhoto = { id: string; url: string; alt: string }

type PhotoResult = { error?: string; success?: string }

/** Where the photos live: the cafe, an event, or an event not created yet. */
export type PhotoStore = {
  upload: (file: File) => Promise<PhotoResult>
  replace: (photo: EditablePhoto, file: File) => Promise<PhotoResult>
  setAlt: (photo: EditablePhoto, alt: string) => Promise<PhotoResult>
  remove: (photo: EditablePhoto) => Promise<PhotoResult>
}

/** Photos save as soon as they are picked; there is no save button. */
export function PhotosEditor({
  photos,
  store,
  deleteWarning,
}: {
  photos: EditablePhoto[]
  store: PhotoStore
  /** What deleting means; without it, photos are deleted without asking. */
  deleteWarning?: string
}) {
  const [isPending, startTransition] = useTransition()
  // Which slot shows the spinner: a photo id, "new", or none for a change that
  // must not block the buttons (saving the text on blur would eat the click).
  const [slot, setSlot] = useState<string | null>(null)
  const busySlot = isPending ? slot : null
  const isBusy = busySlot !== null
  const [photoToDelete, setPhotoToDelete] = useState<EditablePhoto | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const free = maxPhotosPerWorkspace - photos.length

  function run(nextSlot: string | null, task: () => Promise<PhotoResult>) {
    setSlot(nextSlot)
    startTransition(async () => {
      const result = await task().catch(() => ({
        error: "No pudimos guardar el cambio. Inténtalo de nuevo.",
        success: undefined,
      }))
      if (result.error) toast.error(result.error)
      if (result.success) toast.success(result.success)
    })
  }

  function add(fileList: FileList | null) {
    const files = pickPhotos(fileList, free)
    if (files.length === 0 || isBusy) return

    // One request per photo, so several together never exceed the size limit.
    run("new", async () => {
      let success: string | undefined
      for (const file of files) {
        const result = await store.upload(file)
        if (result.error) return result
        success = result.success
      }
      return {
        success: files.length > 1 && success ? "Fotos agregadas." : success,
      }
    })
  }

  function remove(photo: EditablePhoto) {
    run(photo.id, () => store.remove(photo))
  }

  return (
    <>
      <ul aria-busy={isPending} className="grid gap-3 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <li className="flex gap-3 sm:flex-col sm:gap-2" key={photo.id}>
            <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-full">
              <Image
                alt={photo.alt || `Foto ${index + 1}`}
                className="object-cover"
                fill
                sizes="(min-width: 640px) 33vw, 96px"
                src={photo.url}
              />
              {index === 0 && (
                <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-xs font-medium text-white">
                  Portada
                </span>
              )}
              {busySlot === photo.id && (
                <span className="absolute inset-0 grid place-items-center bg-black/55 text-white">
                  <LoaderCircleIcon className="size-6 animate-spin" />
                </span>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Input
                aria-label={`Qué se ve en la foto ${index + 1}`}
                className="h-10 bg-background"
                defaultValue={photo.alt}
                key={photo.alt}
                onBlur={(event) => {
                  const alt = event.target.value.trim()
                  if (alt === photo.alt) return
                  if (!alt) {
                    event.target.value = photo.alt
                    return
                  }
                  // Outside the transition: the text must be there for a click on
                  // the form's button that caused this blur.
                  const saving = store.setAlt(photo, alt)
                  run(null, () => saving)
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return
                  event.preventDefault()
                  event.currentTarget.blur()
                }}
                placeholder="¿Qué se ve en la foto?"
              />
              <div className="flex gap-1">
                <label
                  className={cn(
                    "flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border bg-background text-sm font-medium transition-[background-color] duration-150 ease-out focus-within:ring-3 focus-within:ring-ring/50 hover:bg-muted",
                    isBusy && "pointer-events-none opacity-50"
                  )}
                >
                  <RefreshCwIcon className="size-3.5" />
                  Cambiar
                  <input
                    accept={photoTypes.join()}
                    aria-label={`Cambiar foto ${index + 1}`}
                    className="sr-only"
                    disabled={isBusy}
                    onChange={(event) => {
                      const [file] = pickPhotos(event.target.files, 1)
                      event.target.value = ""
                      if (!file) return
                      run(photo.id, () => store.replace(photo, file))
                    }}
                    type="file"
                  />
                </label>
                <Button
                  aria-label={`Eliminar foto ${index + 1}`}
                  className="size-9"
                  disabled={isBusy}
                  onClick={() =>
                    deleteWarning ? setPhotoToDelete(photo) : remove(photo)
                  }
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <Trash2Icon />
                </Button>
              </div>
            </div>
          </li>
        ))}
        {free > 0 && (
          <li>
            <label
              className={cn(
                "flex min-h-24 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed p-3 text-center text-sm font-medium transition-[background-color,border-color] duration-150 ease-out focus-within:ring-3 focus-within:ring-ring/50 hover:bg-muted/60 sm:aspect-[4/5]",
                isDragging && "border-foreground bg-muted",
                isBusy && "pointer-events-none opacity-60"
              )}
              onDragLeave={() => setIsDragging(false)}
              onDragOver={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDrop={(event) => {
                event.preventDefault()
                setIsDragging(false)
                add(event.dataTransfer.files)
              }}
            >
              {busySlot === "new" ? (
                <>
                  <LoaderCircleIcon className="size-5 animate-spin" />
                  Subiendo...
                </>
              ) : (
                <>
                  <ImagePlusIcon className="size-5" />
                  Agregar foto
                  <span className="text-xs font-normal text-muted-foreground">
                    {free === 1
                      ? "Te queda 1 espacio"
                      : `Te quedan ${free} espacios`}
                  </span>
                </>
              )}
              <input
                accept={photoTypes.join()}
                className="sr-only"
                disabled={isBusy}
                multiple
                onChange={(event) => {
                  add(event.target.files)
                  event.target.value = ""
                }}
                type="file"
              />
            </label>
          </li>
        )}
      </ul>

      {/* The file is erased from storage, so this one cannot be undone. */}
      <Dialog
        onOpenChange={(isOpen) => {
          if (!isOpen) setPhotoToDelete(null)
        }}
        open={photoToDelete !== null}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>¿Eliminar esta foto?</DialogTitle>
            <DialogDescription>{deleteWarning}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button className="h-9" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              className="h-9"
              onClick={() => {
                if (photoToDelete) remove(photoToDelete)
                setPhotoToDelete(null)
              }}
              variant="destructive"
            >
              Eliminar foto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** The files that can be used; explains the ones left out. */
function pickPhotos(fileList: FileList | null, limit: number) {
  const files = Array.from(fileList ?? [])

  if (files.some((file) => !photoTypes.includes(file.type))) {
    toast.error("Solo se permiten imágenes JPG, PNG o WebP.")
    return []
  }
  if (files.some((file) => file.size > maxPhotoSizeBytes)) {
    toast.error(
      `Cada foto puede pesar hasta ${maxPhotoSizeBytes / (1024 * 1024)} MB.`
    )
    return []
  }
  if (files.length > limit) {
    toast.info(
      `El máximo son ${maxPhotosPerWorkspace} fotos. Tomamos solo ${limit}.`
    )
  }

  return files.slice(0, limit)
}
