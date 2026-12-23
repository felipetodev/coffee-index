"use client"

import {
  deleteWorkspacePhotoAction,
  replaceWorkspacePhotoAction,
  updateWorkspacePhotoMetaAction,
  uploadWorkspacePhotosAction,
} from "@/app/dashboard/[workspaceSlug]/fotos/actions"
import type { WorkspacePhoto } from "@/app/dashboard/[workspaceSlug]/fotos/data"
import { PhotosEditor } from "@/app/dashboard/[workspaceSlug]/fotos/photos-editor"
import { toFormData } from "@/app/dashboard/[workspaceSlug]/fotos/to-form-data"

export function CafePhotosEditor({
  photos,
  workspaceSlug,
}: {
  photos: WorkspacePhoto[]
  workspaceSlug: string
}) {
  return (
    <PhotosEditor
      deleteWarning="Desaparece de tu ficha y no se puede recuperar."
      photos={photos}
      store={{
        upload: (file) =>
          uploadWorkspacePhotosAction(
            {},
            toFormData({ workspaceSlug, photos: file })
          ),
        replace: ({ id, alt }, photo) =>
          replaceWorkspacePhotoAction(
            {},
            toFormData({ photoId: id, photo, alt })
          ),
        setAlt: ({ id }, alt) =>
          updateWorkspacePhotoMetaAction({}, toFormData({ photoId: id, alt })),
        remove: ({ id }) =>
          deleteWorkspacePhotoAction({}, toFormData({ photoId: id })),
      }}
    />
  )
}
