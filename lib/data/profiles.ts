import "server-only"

import { logSupabaseError } from "@/lib/supabase/errors"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * The email of someone's account, only for writing to them. Don't store it as a
 * cafe's contact email: that one is part of the public catalog data.
 */
export async function getProfileEmail(clerkUserId: string) {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return null
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("email")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle()

  if (error) {
    logSupabaseError("getProfileEmail", error)
  }

  return (data?.email as string | null | undefined) ?? null
}
