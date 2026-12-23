"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import type { CafeProfileValues } from "@/app/dashboard/[workspaceSlug]/perfil/cafe-profile"
import {
  requireWorkspacePermission,
  workspacePermissions,
} from "@/lib/auth/workspace-policy"
import { slugify } from "@/lib/slug"
import {
  normalizeSocialHandle,
  socialHandle,
  socialUrl,
} from "@/lib/social-links"
import { evaluateCafeAchievements } from "@/lib/data/achievements"
import { geocodeAddresses, type GeoPoint } from "@/lib/geocoding"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

export type WorkspaceProfileActionState = {
  error?: string
  success?: string
}

type WorkspaceAccessContext = {
  cafeId: string
  cafeSlug: string
  workspaceSlug: string
}

const words = z.array(z.string().trim().min(1).max(80)).max(40)

const changesSchema = z
  .strictObject({
    commune: z.string().trim().min(2).max(120),
    addresses: z.array(z.string().trim().min(5).max(300)).min(1).max(30),
    description: z.string().trim().min(2).max(10000),
    hoursText: z.string().trim().max(2000),
    contactEmail: z.union([z.email(), z.literal("")]),
    contactPhone: z.string().trim().max(60),
    website: z.union([z.url({ protocol: /^https?$/ }), z.literal("")]),
    tiktok: z.string().trim().max(300),
    x: z.string().trim().max(300),
    otherSocial: z.string().trim().max(500),
    features: words,
    tags: words,
  })
  .partial()
  // Locations store both, so one without the other would leave them out of sync.
  .refine(
    (changes) =>
      (changes.addresses === undefined) === (changes.commune === undefined)
  )

/** Saves only the values it receives; the rest of the profile stays as is. */
export async function updateCafeProfileAction(
  workspaceSlug: string,
  changes: Partial<CafeProfileValues>
): Promise<WorkspaceProfileActionState> {
  try {
    const slug = z.string().trim().min(1).safeParse(workspaceSlug)
    const parsed = changesSchema.safeParse(changes)

    if (!slug.success || !parsed.success) {
      return { error: "Revisa los datos antes de guardar." }
    }

    const values = parsed.data
    const context = await requireWorkspaceProfileManager(slug.data)
    const supabase = requireSupabaseAdmin()

    // Undefined columns are left out of the request, so they are not touched.
    const { error: cafeError } = await supabase
      .from("cafes")
      .update({
        commune: values.commune,
        description: values.description,
        contact_email: emptyToNull(values.contactEmail),
        contact_phone: emptyToNull(values.contactPhone),
        hours_text: emptyToNull(values.hoursText),
        updated_at: new Date().toISOString(),
      })
      .eq("id", context.cafeId)

    if (cafeError) {
      throw new Error(cafeError.message)
    }

    await Promise.all([
      values.addresses && values.commune
        ? replaceLocations(context.cafeId, values.addresses, values.commune)
        : null,
      replaceSocialLinks(context.cafeId, values),
      values.features
        ? replaceFeatures(context.cafeId, uniqueList(values.features))
        : null,
      values.tags ? replaceTags(context.cafeId, uniqueList(values.tags)) : null,
    ])

    await evaluateCafeAchievements(context.cafeId)
    revalidateProfilePaths(context)

    return { success: "Perfil actualizado." }
  } catch (error) {
    return { error: readableError(error) }
  }
}

async function requireWorkspaceProfileManager(
  workspaceSlug: string
): Promise<WorkspaceAccessContext> {
  const context = await requireWorkspacePermission({
    workspaceSlug,
    permission: workspacePermissions.profileEdit,
    unauthorizedMessage: "No tienes permisos para editar este perfil.",
  })

  return {
    cafeId: context.cafeId,
    cafeSlug: context.cafeSlug,
    workspaceSlug: context.workspaceSlug,
  }
}

async function replaceLocations(
  cafeId: string,
  addresses: string[],
  commune: string
) {
  const supabase = requireSupabaseAdmin()

  const { data: existing } = await supabase
    .from("cafe_locations")
    .select("address, lat, lng")
    .eq("cafe_id", cafeId)
  const known = new Map<string, GeoPoint>()

  for (const row of existing ?? []) {
    if (row.lat != null && row.lng != null) {
      known.set(row.address, { lat: row.lat, lng: row.lng })
    }
  }

  const points = await geocodeAddresses(addresses, commune, known)

  const { error: deleteError } = await supabase
    .from("cafe_locations")
    .delete()
    .eq("cafe_id", cafeId)

  if (deleteError) {
    throw new Error(deleteError.message)
  }

  const { error } = await supabase.from("cafe_locations").insert(
    addresses.map((address, index) => ({
      cafe_id: cafeId,
      address,
      commune,
      lat: points[index]?.lat ?? null,
      lng: points[index]?.lng ?? null,
      sort_order: index,
    }))
  )

  if (error) {
    throw new Error(error.message)
  }
}

async function replaceSocialLinks(
  cafeId: string,
  values: {
    website?: string
    tiktok?: string
    x?: string
    otherSocial?: string
  }
) {
  const platforms = [
    values.website === undefined ? null : "website",
    values.tiktok === undefined ? null : "tiktok",
    values.x === undefined ? null : "x",
    values.otherSocial === undefined ? null : "other",
  ].filter((platform) => platform !== null)

  if (platforms.length === 0) {
    return
  }

  const supabase = requireSupabaseAdmin()

  const { error: deleteError } = await supabase
    .from("cafe_social_links")
    .delete()
    .eq("cafe_id", cafeId)
    .in("platform", platforms)

  if (deleteError) {
    throw new Error(deleteError.message)
  }

  const rows = [
    values.website
      ? {
          cafe_id: cafeId,
          platform: "website",
          url: values.website,
          handle: null,
          normalized_handle: null,
          label: "Website",
        }
      : null,
    values.tiktok
      ? {
          cafe_id: cafeId,
          platform: "tiktok",
          url: socialUrl("tiktok", values.tiktok),
          handle: socialHandle(values.tiktok),
          normalized_handle: normalizeSocialHandle(values.tiktok),
          label: "TikTok",
        }
      : null,
    values.x
      ? {
          cafe_id: cafeId,
          platform: "x",
          url: socialUrl("x", values.x),
          handle: socialHandle(values.x),
          normalized_handle: normalizeSocialHandle(values.x),
          label: "X",
        }
      : null,
    values.otherSocial
      ? {
          cafe_id: cafeId,
          platform: "other",
          url: values.otherSocial.startsWith("http") ? values.otherSocial : "",
          handle: values.otherSocial.startsWith("http")
            ? null
            : socialHandle(values.otherSocial),
          normalized_handle: null,
          label: "Otro",
        }
      : null,
  ].filter((row): row is NonNullable<typeof row> => Boolean(row))

  if (rows.length === 0) {
    return
  }

  const { error } = await supabase.from("cafe_social_links").insert(rows)

  if (error) {
    throw new Error(error.message)
  }
}

async function replaceFeatures(cafeId: string, features: string[]) {
  const supabase = requireSupabaseAdmin()

  const { error: deleteError } = await supabase
    .from("cafe_features")
    .delete()
    .eq("cafe_id", cafeId)

  if (deleteError) {
    throw new Error(deleteError.message)
  }

  for (const feature of features) {
    const slug = slugify(feature)

    const { error: featureError } = await supabase
      .from("features")
      .upsert({ slug, label: feature }, { onConflict: "slug" })

    if (featureError) {
      throw new Error(featureError.message)
    }

    const { error } = await supabase
      .from("cafe_features")
      .insert({ cafe_id: cafeId, feature_slug: slug })

    if (error) {
      throw new Error(error.message)
    }
  }
}

async function replaceTags(cafeId: string, tags: string[]) {
  const supabase = requireSupabaseAdmin()

  const { error: deleteError } = await supabase
    .from("cafe_tags")
    .delete()
    .eq("cafe_id", cafeId)

  if (deleteError) {
    throw new Error(deleteError.message)
  }

  for (const tag of tags) {
    const slug = slugify(tag)

    const { error: tagError } = await supabase
      .from("tags")
      .upsert({ slug, name: tag }, { onConflict: "slug" })

    if (tagError) {
      throw new Error(tagError.message)
    }

    const { error } = await supabase
      .from("cafe_tags")
      .insert({ cafe_id: cafeId, tag_slug: slug })

    if (error) {
      throw new Error(error.message)
    }
  }
}

function revalidateProfilePaths(context: WorkspaceAccessContext) {
  revalidatePath("/")
  revalidatePath("/cafeterias/[slug]", "page")
  revalidatePath(`/cafeterias/${context.cafeSlug}`)
  revalidatePath(`/dashboard/${context.workspaceSlug}/perfil`)
}

function requireSupabaseAdmin() {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    throw new Error("Supabase admin no está configurado.")
  }

  return supabase
}

function uniqueList(values: string[]) {
  const seen = new Set<string>()
  const result: string[] = []

  for (const value of values) {
    const label = value.trim()
    const slug = slugify(label)

    if (!label || seen.has(slug)) {
      continue
    }

    seen.add(slug)
    result.push(label)
  }

  return result
}

function emptyToNull(value: string | undefined) {
  return value === "" ? null : value
}

function readableError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "No pudimos completar la acción."
}
