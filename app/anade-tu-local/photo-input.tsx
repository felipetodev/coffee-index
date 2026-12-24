"use client"

import { ImagePlusIcon } from "lucide-react"
import { toast } from "sonner"

import { shrinkPhoto } from "@/app/anade-tu-local/shrink-photo"

export type DraftPhoto = { file: File; url: string }

export function PhotoInput({
  hasPhoto,
  onChange,
}: {
  hasPhoto: boolean
  onChange: (photo: DraftPhoto) => void
}) {
  async function pick(file: File) {
    try {
      const photo = await shrinkPhoto(file)
      onChange({ file: photo, url: URL.createObjectURL(photo) })
    } catch {
      toast.error("No pudimos leer esa foto. Prueba con un JPG o PNG.")
    }
  }

  return (
    <label className="mb-2 flex h-11 cursor-pointer items-center gap-2 rounded-full bg-black/45 px-4 text-sm font-medium backdrop-blur-sm transition-[background-color] duration-150 ease-out hover:bg-black/65 has-focus-visible:ring-3 has-focus-visible:ring-white/70">
      <input
        accept="image/*"
        className="sr-only"
        onChange={({ currentTarget }) => {
          const file = currentTarget.files?.[0]
          // Lets them pick the same file again.
          currentTarget.value = ""
          if (file) void pick(file)
        }}
        type="file"
      />
      <ImagePlusIcon className="size-4" />
      {hasPhoto ? "Cambiar la foto" : "Poner una foto"}
    </label>
  )
}
