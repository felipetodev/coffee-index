import "server-only"

import { auth } from "@clerk/nextjs/server"

import { logSupabaseError } from "@/lib/supabase/errors"
import {
  createPublicSupabaseClient,
  createSupabaseAdminClient,
} from "@/lib/supabase/server"

export type AchievementKey =
  | "first_brew"
  | "verified_roaster"
  | "event_host"
  | "first_review"
  | "picture_perfect"
  | "on_the_map"
  | "community_favorite"
  | "local_discovery"

export type CafeAchievementViewModel = {
  key: AchievementKey
  name: string
  description: string
  level: number
  metricValue: number
  awardedAt: string
  spriteIndex: number
}

type AchievementCatalogItem = {
  key: AchievementKey
  name: string
  description: string
  spriteIndex: number
  thresholds: number[]
}

type AchievementRow = {
  achievement_key: AchievementKey
  level: number
  metric_value: number
  awarded_at: string
}

type CafeAchievementSignalRow = {
  id: string
  status: string
  description: string | null
  commune: string | null
  hours_text: string | null
  workspaces:
    | {
        verification_status: string | null
        verified_at: string | null
      }
    | {
        verification_status: string | null
        verified_at: string | null
      }[]
    | null
  cafe_locations: { id: string }[] | null
  cafe_features: { feature_slug: string }[] | null
  cafe_tags: { tag_slug: string }[] | null
  cafe_social_links: { platform: string; url: string | null }[] | null
}

type AchievementMetric = {
  key: AchievementKey
  value: number
}

export const achievementCatalog = [
  {
    key: "first_brew",
    name: "First Brew",
    description: "Primera publicación del local",
    spriteIndex: 0,
    thresholds: [1],
  },
  {
    key: "verified_roaster",
    name: "Verified Roaster",
    description: "Local verificado",
    spriteIndex: 1,
    thresholds: [1],
  },
  {
    key: "event_host",
    name: "Event Host",
    description: "Primer evento publicado",
    spriteIndex: 2,
    thresholds: [1],
  },
  {
    key: "first_review",
    name: "First Review",
    description: "Primera review aprobada",
    spriteIndex: 3,
    thresholds: [1],
  },
  {
    key: "picture_perfect",
    name: "Picture Perfect",
    description: "10 fotos publicadas",
    spriteIndex: 4,
    thresholds: [10],
  },
  {
    key: "on_the_map",
    name: "On The Map",
    description: "Perfil completo",
    spriteIndex: 5,
    thresholds: [1],
  },
  {
    key: "community_favorite",
    name: "Community Favorite",
    description: "Favoritos de la comunidad",
    spriteIndex: 6,
    thresholds: [50, 250, 1000],
  },
  {
    key: "local_discovery",
    name: "Local Discovery",
    description: "Visitas únicas al perfil",
    spriteIndex: 7,
    thresholds: [100, 1000, 10000],
  },
] as const satisfies readonly AchievementCatalogItem[]

const catalogByKey = new Map(
  achievementCatalog.map((achievement) => [achievement.key, achievement])
)

export async function getPublicCafeAchievements(
  cafeId: string
): Promise<CafeAchievementViewModel[]> {
  const supabase = createPublicSupabaseClient()

  if (!supabase) {
    return []
  }

  const { data, error } = await supabase
    .from("cafe_achievements")
    .select("achievement_key, level, metric_value, awarded_at")
    .eq("cafe_id", cafeId)
    .order("awarded_at", { ascending: true })

  if (error || !data) {
    logSupabaseError("getPublicCafeAchievements", error, { cafeId })
    return []
  }

  return (data as AchievementRow[])
    .map((row) => {
      const catalogItem = catalogByKey.get(row.achievement_key)

      if (!catalogItem) {
        return null
      }

      const achievement: CafeAchievementViewModel = {
        key: row.achievement_key,
        name: catalogItem.name,
        description: catalogItem.description,
        level: row.level,
        metricValue: row.metric_value,
        awardedAt: row.awarded_at,
        spriteIndex: catalogItem.spriteIndex,
      }

      return achievement
    })
    .filter((achievement): achievement is CafeAchievementViewModel =>
      Boolean(achievement)
    )
}

export async function recordCafeProfileVisit({
  cafeId,
  guestVisitorId,
}: {
  cafeId: string
  guestVisitorId?: string
}): Promise<boolean> {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return false
  }

  const { userId } = await auth()
  const normalizedGuestVisitorId = guestVisitorId
    ? normalizeGuestVisitorId(guestVisitorId)
    : ""
  const visitorKey = userId ? `user:${userId}` : null

  if (!visitorKey && !normalizedGuestVisitorId) {
    return false
  }

  const { error } = await supabase.from("cafe_profile_visits").insert({
    cafe_id: cafeId,
    visitor_key: visitorKey ?? `guest:${normalizedGuestVisitorId}`,
  })

  if (error) {
    if (error.code === "23505") {
      return false
    }

    logSupabaseError("recordCafeProfileVisit", error, { cafeId })
    return false
  }

  return evaluateCafeAchievements(cafeId)
}

export async function evaluateCafeAchievements(
  cafeId: string
): Promise<boolean> {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return false
  }

  const [metrics, verifiedAt] = await Promise.all([
    getAchievementMetrics(cafeId),
    getCafeVerifiedAt(cafeId),
  ])
  const awardableMetrics = metrics
    .map((metric) => ({
      ...metric,
      level: levelForMetric(metric.key, metric.value),
    }))
    .filter((metric) => metric.level > 0)

  if (awardableMetrics.length === 0) {
    return false
  }

  const { data: existingRows, error: existingError } = await supabase
    .from("cafe_achievements")
    .select("achievement_key, level, awarded_at")
    .eq("cafe_id", cafeId)

  if (existingError) {
    logSupabaseError("evaluateCafeAchievements existing", existingError, {
      cafe_id: cafeId,
    })
    return false
  }

  const existingByKey = new Map(
    (
      (existingRows ?? []) as Pick<
        AchievementRow,
        "achievement_key" | "awarded_at" | "level"
      >[]
    ).map((row) => [row.achievement_key, row])
  )
  const now = new Date().toISOString()
  const insertRows: {
    achievement_key: AchievementKey
    cafe_id: string
    level: number
    metric_value: number
    updated_at: string
  }[] = []
  const updateRows: {
    achievement_key: AchievementKey
    awarded_at?: string
    level: number
    metric_value: number
    updated_at: string
  }[] = []

  for (const metric of awardableMetrics) {
    const existing = existingByKey.get(metric.key)
    const existingIsValid =
      existing && verifiedAt
        ? new Date(existing.awarded_at).getTime() >=
          new Date(verifiedAt).getTime()
        : Boolean(existing)

    if (existing && existingIsValid && metric.level <= existing.level) {
      continue
    }

    if (!existing) {
      insertRows.push({
        cafe_id: cafeId,
        achievement_key: metric.key,
        level: metric.level,
        metric_value: metric.value,
        updated_at: now,
      })
      continue
    }

    updateRows.push({
      achievement_key: metric.key,
      awarded_at: existingIsValid ? undefined : now,
      level: metric.level,
      metric_value: metric.value,
      updated_at: now,
    })
  }

  if (insertRows.length === 0 && updateRows.length === 0) {
    return false
  }

  const [{ error: insertError }, ...updateResults] = await Promise.all([
    insertRows.length > 0
      ? supabase.from("cafe_achievements").insert(insertRows)
      : Promise.resolve({ error: null }),
    ...updateRows.map((row) =>
      supabase
        .from("cafe_achievements")
        .update({
          ...(row.awarded_at ? { awarded_at: row.awarded_at } : {}),
          level: row.level,
          metric_value: row.metric_value,
          updated_at: row.updated_at,
        })
        .eq("cafe_id", cafeId)
        .eq("achievement_key", row.achievement_key)
    ),
  ])

  const updateError =
    updateResults.find((result) => result.error)?.error ?? null

  if (insertError || updateError) {
    logSupabaseError(
      "evaluateCafeAchievements write",
      insertError ?? updateError,
      {
        cafeId,
      }
    )
    return false
  }

  return true
}

async function getAchievementMetrics(
  cafeId: string
): Promise<AchievementMetric[]> {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return []
  }

  const { data: cafe } = await supabase
    .from("cafes")
    .select(
      `
          id,
          status,
          description,
          commune,
          hours_text,
          workspaces(verification_status, verified_at),
          cafe_locations(id),
          cafe_features(feature_slug),
          cafe_tags(tag_slug),
          cafe_social_links(platform, url)
        `
    )
    .eq("id", cafeId)
    .maybeSingle()

  if (!cafe) {
    return []
  }

  const row = cafe as unknown as CafeAchievementSignalRow
  const workspace = firstRelation(row.workspaces)
  const verifiedAt = workspace?.verified_at ?? null

  if (workspace?.verification_status !== "verified" || !verifiedAt) {
    return []
  }

  const [
    reviewCount,
    favoriteCount,
    eventCount,
    visitCount,
    approvedPhotoCount,
  ] = await Promise.all([
    countRows("cafe_reviews", cafeId, {
      status: "approved",
    }),
    countRows("cafe_favorites", cafeId),
    countPublishedEvents(cafeId),
    countRows("cafe_profile_visits", cafeId),
    countRows("cafe_media", cafeId, {
      status: "approved",
    }),
  ])

  return [
    {
      key: "first_brew",
      value: row.status === "published" ? 1 : 0,
    },
    {
      key: "verified_roaster",
      value: workspace?.verification_status === "verified" ? 1 : 0,
    },
    {
      key: "event_host",
      value: eventCount,
    },
    {
      key: "first_review",
      value: reviewCount,
    },
    {
      key: "picture_perfect",
      value: approvedPhotoCount,
    },
    {
      key: "on_the_map",
      value: hasCompleteProfile(row) ? 1 : 0,
    },
    {
      key: "community_favorite",
      value: favoriteCount,
    },
    {
      key: "local_discovery",
      value: visitCount,
    },
  ]
}

async function getCafeVerifiedAt(cafeId: string) {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return null
  }

  const { data, error } = await supabase
    .from("cafes")
    .select("workspaces(verified_at)")
    .eq("id", cafeId)
    .maybeSingle()

  if (error || !data) {
    logSupabaseError("getCafeVerifiedAt", error, { cafeId })
    return null
  }

  return (
    firstRelation(
      (
        data as unknown as {
          workspaces:
            | { verified_at: string | null }
            | { verified_at: string | null }[]
            | null
        }
      ).workspaces
    )?.verified_at ?? null
  )
}

async function countRows(
  table:
    | "cafe_reviews"
    | "cafe_favorites"
    | "cafe_media"
    | "cafe_profile_visits",
  cafeId: string,
  filters: {
    status?: string
  } = {}
) {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return 0
  }

  let query = supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("cafe_id", cafeId)

  if (filters.status) {
    query = query.eq("status", filters.status)
  }

  const { count, error } = await query

  if (error) {
    logSupabaseError("countAchievementRows", error, { table, cafeId })
    return 0
  }

  return count ?? 0
}

async function countPublishedEvents(cafeId: string) {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return 0
  }

  const { data: cafe, error: cafeError } = await supabase
    .from("cafes")
    .select("workspace_id")
    .eq("id", cafeId)
    .maybeSingle()

  if (cafeError || !cafe?.workspace_id) {
    logSupabaseError("countPublishedEvents cafe", cafeError, { cafeId })
    return 0
  }

  const { count, error } = await supabase
    .from("events")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", cafe.workspace_id)
    .eq("status", "published")

  if (error) {
    logSupabaseError("countPublishedEvents events", error, { cafeId })
    return 0
  }

  return count ?? 0
}

function levelForMetric(key: AchievementKey, value: number) {
  const thresholds = catalogByKey.get(key)?.thresholds ?? []

  return thresholds.reduce(
    (level, threshold, index) => (value >= threshold ? index + 1 : level),
    0
  )
}

function hasCompleteProfile(row: CafeAchievementSignalRow) {
  const hasSocialLink = (row.cafe_social_links ?? []).some(
    (link) =>
      (link.platform === "instagram" || link.platform === "website") &&
      Boolean(link.url?.trim())
  )
  const hasTaxonomy =
    (row.cafe_features ?? []).length > 0 || (row.cafe_tags ?? []).length > 0

  return Boolean(
    row.status === "published" &&
    row.description?.trim() &&
    row.commune?.trim() &&
    row.hours_text?.trim() &&
    (row.cafe_locations ?? []).length > 0 &&
    hasSocialLink &&
    hasTaxonomy
  )
}

function normalizeGuestVisitorId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)
}

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value
}
