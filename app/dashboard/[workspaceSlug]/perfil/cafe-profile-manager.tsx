"use client"

import { ImagesIcon, LockIcon, type LucideIcon } from "lucide-react"
import { useState } from "react"

import {
  EditableRow,
  RowIcon,
  type EditableRowState,
} from "@/app/dashboard/[workspaceSlug]/editable-row"
import type { WorkspacePhoto } from "@/app/dashboard/[workspaceSlug]/fotos/data"
import { maxPhotosPerWorkspace } from "@/app/dashboard/[workspaceSlug]/fotos/photo-rules"
import { CafePhotosEditor } from "@/app/dashboard/[workspaceSlug]/fotos/cafe-photos-editor"
import {
  getProfilePlans,
  toCafeViewModel,
  type CafeProfile,
} from "@/app/dashboard/[workspaceSlug]/perfil/cafe-profile"
import { PlanStrip } from "@/app/dashboard/[workspaceSlug]/perfil/profile-editors"
import { ProfileFieldEditor } from "@/app/dashboard/[workspaceSlug]/perfil/profile-field-editor"
import {
  getProfileField,
  type ProfileFieldId,
} from "@/app/dashboard/[workspaceSlug]/perfil/profile-fields"
import { CafeCard } from "@/components/cafe-card"

type RowId = ProfileFieldId | "fotos"

const sections: { title: string; rows: RowId[]; isPrivate?: boolean }[] = [
  {
    title: "Lo que se ve primero",
    rows: ["fotos", "descripcion", "etiquetas"],
  },
  {
    title: "Para que te visiten",
    rows: ["horario", "ubicacion", "caracteristicas", "web"],
  },
  {
    title: "No se ve en tu ficha",
    rows: ["contacto", "redes"],
    isPrivate: true,
  },
]

/** Everything an owner can edit on one screen, with its current value. */
export function CafeProfileManager({
  profile,
  photos,
  workspaceSlug,
  canEditProfile,
  canManageMedia,
}: {
  profile: CafeProfile
  photos: WorkspacePhoto[]
  workspaceSlug: string
  canEditProfile: boolean
  canManageMedia: boolean
}) {
  const [openRows, setOpenRows] = useState<RowId[]>([])

  function setOpen(id: RowId, isOpen: boolean) {
    setOpenRows((current) =>
      isOpen
        ? [...current.filter((row) => row !== id), id]
        : current.filter((row) => row !== id)
    )
  }

  const rowProps = (id: RowId) => ({
    isOpen: openRows.includes(id),
    onOpenChange: (isOpen: boolean) => setOpen(id, isOpen),
  })

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
      <div className="grid min-w-0 grid-cols-1 gap-8">
        <MissingFields
          canEditProfile={canEditProfile}
          canManageMedia={canManageMedia}
          onSelect={(id) => {
            setOpen(id, true)
            document
              .getElementById(rowElementId(id))
              ?.scrollIntoView({ behavior: "instant", block: "center" })
          }}
          photos={photos}
          profile={profile}
        />

        {!canEditProfile && (
          <p className="text-sm text-muted-foreground">
            {canManageMedia
              ? "Puedes cambiar las fotos. El resto lo edita un administrador del local."
              : "Solo un administrador del local puede hacer cambios."}
          </p>
        )}

        {sections.map((section) => (
          <section className="grid grid-cols-1 gap-2" key={section.title}>
            <h2 className="text-sm font-medium text-muted-foreground">
              {section.title}
            </h2>
            <div className="divide-y overflow-hidden rounded-xl border bg-card">
              {section.rows.map((id) =>
                id === "fotos" ? (
                  <EditableRow
                    add="Agrega fotos de tu café"
                    canEdit={canManageMedia}
                    help="La primera es la portada en el catálogo. Se publican apenas las eliges."
                    elementId={rowElementId(id)}
                    key={id}
                    leading={<RowIcon icon={ImagesIcon} />}
                    label="Fotos"
                    summary={
                      photos.length > 0
                        ? `${photos.length} de ${maxPhotosPerWorkspace} publicadas`
                        : ""
                    }
                    {...rowProps(id)}
                  >
                    <CafePhotosEditor
                      photos={photos}
                      workspaceSlug={workspaceSlug}
                    />
                  </EditableRow>
                ) : (
                  <FieldRow
                    canEdit={canEditProfile}
                    id={id}
                    key={id}
                    profile={profile}
                    workspaceSlug={workspaceSlug}
                    {...rowProps(id)}
                  />
                )
              )}
            </div>
          </section>
        ))}

        <div className="flex gap-2 text-sm text-muted-foreground">
          <LockIcon className="mt-0.5 size-4 shrink-0" />
          <div>
            <p>
              {[profile.name, profile.instagram].filter(Boolean).join(" · ")}
            </p>
            <p>
              El nombre y el Instagram los cambiamos nosotros.{" "}
              <a
                className="font-medium text-foreground underline underline-offset-4"
                href="mailto:contactme@felipetodev.com?subject=Cambiar%20nombre%20o%20Instagram"
              >
                Escríbenos
              </a>
            </p>
          </div>
        </div>
      </div>

      <aside className="grid gap-3 max-lg:max-w-sm lg:sticky lg:top-6">
        <h2 className="text-sm font-medium text-muted-foreground">
          Así apareces en el catálogo
        </h2>
        <div inert>
          <CafeCard
            animateEntrance={false}
            cafe={toCafeViewModel(profile, photos)}
            distance={null}
            index={0}
            isFavorite={false}
            isSignedIn={false}
            // The card remembers the photo it shows; start over if they change.
            key={photos.map((photo) => photo.url).join()}
          />
        </div>
        <PlanStrip plans={getProfilePlans(profile)} />
      </aside>
    </div>
  )
}

/** Shortcuts to what a visitor would miss. */
function MissingFields({
  profile,
  photos,
  canEditProfile,
  canManageMedia,
  onSelect,
}: {
  profile: CafeProfile
  photos: WorkspacePhoto[]
  canEditProfile: boolean
  canManageMedia: boolean
  onSelect: (id: RowId) => void
}) {
  const missing = sections
    .filter((section) => !section.isPrivate)
    .flatMap((section) => section.rows)
    .flatMap((id): { id: RowId; icon: LucideIcon; label: string }[] => {
      if (id === "fotos") {
        return canManageMedia && photos.length < maxPhotosPerWorkspace
          ? [
              {
                id,
                icon: ImagesIcon,
                label: photos.length > 0 ? "Más fotos" : "Fotos",
              },
            ]
          : []
      }
      const field = getProfileField(id)
      return canEditProfile && field.isMissing(profile) ? [field] : []
    })

  if (missing.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p className="mr-1 text-muted-foreground">Te falta:</p>
      {missing.map(({ id, icon: Icon, label }) => (
        <button
          className="flex h-8 items-center gap-1.5 rounded-full border border-dashed px-3 font-medium transition-[background-color] duration-150 ease-out outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          key={id}
          onClick={() => onSelect(id)}
          type="button"
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  )
}

function FieldRow({
  id,
  profile,
  workspaceSlug,
  canEdit,
  isOpen,
  onOpenChange,
}: EditableRowState & {
  id: ProfileFieldId
  profile: CafeProfile
  workspaceSlug: string
  canEdit: boolean
}) {
  const field = getProfileField(id)
  // Closing the row keeps the draft; canceling or saving starts a new one.
  const [draftNumber, setDraftNumber] = useState(0)
  const saved = JSON.stringify(field.keys.map((key) => profile[key]))

  function close() {
    setDraftNumber((current) => current + 1)
    onOpenChange(false)
    document
      .getElementById(rowElementId(id))
      ?.querySelector("button")
      ?.focus({ preventScroll: true })
  }

  return (
    <EditableRow
      add={field.add}
      canEdit={canEdit}
      help={field.help}
      elementId={rowElementId(id)}
      isOpen={isOpen}
      label={field.label}
      leading={<RowIcon icon={field.icon} />}
      onOpenChange={onOpenChange}
      summary={field.summary(profile)}
    >
      <ProfileFieldEditor
        field={field}
        isOpen={isOpen}
        key={`${draftNumber}-${saved}`}
        onCancel={close}
        onDone={close}
        profile={profile}
        workspaceSlug={workspaceSlug}
      />
    </EditableRow>
  )
}

function rowElementId(id: RowId) {
  return `campo-${id}`
}
