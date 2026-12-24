"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import {
  maxPhotoSizeBytes,
  photoTypes,
} from "@/app/dashboard/[workspaceSlug]/fotos/photo-rules"
import {
  canUserAddLocal,
  getCurrentClerkUserId,
  syncCurrentUserProfile,
} from "@/lib/auth/platform-admin"
import {
  assertNoCafeDuplicate,
  checkCafeDuplicateByInstagram,
} from "@/lib/data/duplicate-cafes"
import { getProfileEmail } from "@/lib/data/profiles"
import { sendTransactionalEmail } from "@/lib/email"
import { slugify } from "@/lib/slug"
import {
  normalizeInstagramInput,
  normalizeSocialHandle,
} from "@/lib/social-links"
import { formatSupabaseSetupError } from "@/lib/supabase/errors"
import { createSupabaseAdminClient } from "@/lib/supabase/server"
import type { CafeSubmissionPayload } from "@/lib/types"

const mediaBucket = "cafe-media"

const submissionSchema = z.object({
  name: z.string().trim().min(2).max(80),
  instagram: z
    .string()
    .transform(normalizeSocialHandle)
    .pipe(z.string().regex(/^[\w.]{2,30}$/)),
  addresses: z
    .array(z.string().trim().max(200))
    .max(20)
    .transform((addresses) => addresses.filter(Boolean))
    .refine((addresses) => addresses.some((address) => address.length >= 5)),
  commune: z.string().trim().min(2).max(80),
  hours: z.string().trim().max(1000),
  features: z.array(z.string().trim().min(1).max(80)).max(40),
  description: z.string().trim().max(10000),
})

const duplicateCafeMessage =
  "Ya existe un local o una solicitud activa con ese Instagram."

export async function submitCafeAction(
  formData: FormData
): Promise<{ error?: string }> {
  const requesterClerkUserId = await getCurrentClerkUserId()

  if (!requesterClerkUserId) {
    return { error: "Entra a tu cuenta para enviar tu café." }
  }

  if (!(await canUserAddLocal(requesterClerkUserId))) {
    return { error: "Tu cuenta ya administra un café." }
  }

  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return { error: "Supabase admin no está configurado." }
  }

  await syncCurrentUserProfile(requesterClerkUserId)

  const parsed = submissionSchema.safeParse(
    parseJson(String(formData.get("cafe") ?? ""))
  )
  const photo = formData.get("photo")

  if (!parsed.success) {
    return { error: "Revisa el nombre, la dirección y el Instagram." }
  }

  if (photo !== null && !isValidPhoto(photo)) {
    return { error: "La foto tiene que ser JPG, PNG o WebP de hasta 5 MB." }
  }

  const { name, instagram, hours, ...cafe } = parsed.data

  try {
    assertNoCafeDuplicate(await checkCafeDuplicateByInstagram(instagram))
  } catch {
    return { error: duplicateCafeMessage }
  }

  let photoPath: string | null = null

  if (photo !== null) {
    photoPath = `submissions/${randomUUID()}.${photo.type.split("/")[1]}`
    const { error } = await supabase.storage
      .from(mediaBucket)
      .upload(photoPath, Buffer.from(await photo.arrayBuffer()), {
        contentType: photo.type,
      })

    if (error) {
      console.error("[submitCafeAction] photo upload failed", error)
      return { error: "No pudimos subir la foto. Inténtalo de nuevo." }
    }
  }

  const payload: CafeSubmissionPayload = {
    ...cafe,
    name,
    instagram: normalizeInstagramInput(instagram),
    hours: hours || undefined,
    tags: [],
    images: photoPath ? [{ label: `Foto de ${name}`, src: photoPath }] : [],
  }

  const { error } = await supabase.from("cafe_submissions").insert({
    requester_clerk_user_id: requesterClerkUserId,
    submission_slug: slugify(name),
    instagram_handle: instagram,
    status: "pending",
    payload,
  })

  if (error) {
    if (photoPath) {
      await supabase.storage.from(mediaBucket).remove([photoPath])
    }

    return { error: formatSupabaseSetupError(error) }
  }

  try {
    const email = await getProfileEmail(requesterClerkUserId)

    if (email) {
      await sendTransactionalEmail({
        to: email,
        subject: "Recibimos tu local en The Coffee Index",
        html: `<p>Hola, recibimos la información de ${escapeHtml(name)}. Revisaremos el local y te avisaremos cuando sea aprobado.</p>`,
      })
    }
  } catch (emailError) {
    // It's already saved: sending it again would only find a duplicate.
    console.error("[submitCafeAction] email failed", emailError)
  }

  revalidatePath("/admin/submissions")

  return {}
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function isValidPhoto(value: FormDataEntryValue): value is File {
  return (
    value instanceof File &&
    photoTypes.includes(value.type) &&
    value.size > 0 &&
    value.size <= maxPhotoSizeBytes
  )
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}
