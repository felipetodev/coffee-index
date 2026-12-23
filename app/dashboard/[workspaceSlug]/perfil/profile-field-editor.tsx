"use client"

import {
  startTransition,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react"
import { toast } from "sonner"

import { updateCafeProfileAction } from "@/app/dashboard/[workspaceSlug]/perfil/actions"
import {
  getProfilePlans,
  type CafeProfile,
  type CafeProfileValues,
} from "@/app/dashboard/[workspaceSlug]/perfil/cafe-profile"
import type { ProfileField } from "@/app/dashboard/[workspaceSlug]/perfil/profile-fields"
import { Button } from "@/components/ui/button"

/** One field with its own draft and its own save button. */
export function ProfileFieldEditor({
  field,
  profile,
  workspaceSlug,
  isOpen,
  onDone,
  onCancel,
}: {
  field: ProfileField
  profile: CafeProfile
  workspaceSlug: string
  isOpen: boolean
  onDone: () => void
  onCancel: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [changes, setChanges] = useState<Partial<CafeProfileValues>>({})
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()
  const draft = { ...profile, ...changes }
  const isDirty = field.keys.some(
    (key) => JSON.stringify(draft[key]) !== JSON.stringify(profile[key])
  )

  useEffect(() => {
    // On touch devices focusing would open the keyboard over the editor.
    if (!isOpen || !window.matchMedia("(pointer: fine)").matches) return
    formRef.current
      ?.querySelector<HTMLElement>(
        "button[aria-pressed], input, textarea, select"
      )
      ?.focus({ preventScroll: true })
  }, [isOpen])

  function save() {
    const problem = field.validate?.(draft) ?? null
    setError(problem)
    if (problem) return
    if (!isDirty) {
      onDone()
      return
    }

    const previous = pickValues(profile, field)
    const next = pickValues({ ...draft, ...field.clean?.(draft) }, field)

    startSaving(async () => {
      const failure = await saveValues(workspaceSlug, next)
      if (failure) {
        setError(failure)
        return
      }
      toast.success(field.saved, {
        action: {
          label: "Deshacer",
          onClick: () =>
            startTransition(async () => {
              const undoFailure = await saveValues(workspaceSlug, previous)
              if (undoFailure) toast.error(undoFailure)
              else toast.success("Volvió a como estaba.")
            }),
        },
      })
      onDone()
    })
  }

  return (
    <form
      className="grid gap-4"
      noValidate
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isDirty) onCancel()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        if (!isSaving) save()
      }}
      ref={formRef}
    >
      <field.Editor
        draft={draft}
        plans={getProfilePlans(draft)}
        update={(values) => {
          setError(null)
          setChanges((current) => ({ ...current, ...values }))
        }}
      />
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button className="h-9 px-3.5" disabled={isSaving} type="submit">
          {isSaving ? "Guardando..." : "Guardar"}
        </Button>
        <Button
          className="h-9 px-3.5"
          disabled={isSaving}
          onClick={onCancel}
          type="button"
          variant="ghost"
        >
          Cancelar
        </Button>
      </div>
    </form>
  )
}

function pickValues(
  profile: CafeProfile,
  field: ProfileField
): Partial<CafeProfileValues> {
  return Object.fromEntries(field.keys.map((key) => [key, profile[key]]))
}

/** Returns what went wrong, or null when it was saved. */
async function saveValues(
  workspaceSlug: string,
  values: Partial<CafeProfileValues>
) {
  try {
    const result = await updateCafeProfileAction(workspaceSlug, values)
    return result.error ?? null
  } catch {
    return "No pudimos guardar. Revisa tu conexión e inténtalo de nuevo."
  }
}
