import "server-only"

import { createSupabaseAdminClient } from "@/lib/supabase/server"

/** What the dashboard header needs on every section. */
export async function getWorkspaceSummary(workspaceSlug: string) {
  const { data } =
    (await createSupabaseAdminClient()
      ?.from("workspaces")
      .select("name, verification_status, cafes(slug, name)")
      .eq("slug", workspaceSlug)
      .maybeSingle()) ?? {}

  if (!data) {
    return null
  }

  const cafe = data.cafes?.[0]

  return {
    name: cafe?.name ?? data.name,
    cafeSlug: cafe?.slug ?? workspaceSlug,
    isVerified: data.verification_status === "verified",
  }
}
