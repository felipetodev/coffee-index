import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import { recordCafeProfileVisit } from "@/lib/data/achievements"
import { createSupabaseAdminClient } from "@/lib/supabase/server"
import {
  getVerifiedGuestVisitorId,
  visitorCookieName,
} from "@/lib/visitor-cookie"

type VisitRouteProps = {
  params: Promise<{
    cafeId: string
  }>
}

export async function POST(_request: Request, { params }: VisitRouteProps) {
  const { cafeId } = await params
  const cookieStore = await cookies()
  const guestVisitorId = await getVerifiedGuestVisitorId(
    cookieStore.get(visitorCookieName)?.value
  )

  const awarded = await recordCafeProfileVisit({
    cafeId,
    guestVisitorId: guestVisitorId ?? undefined,
  })

  if (awarded) {
    const cafeSlug = await getCafeSlug(cafeId)

    if (cafeSlug) {
      revalidatePath(`/cafeterias/${cafeSlug}`)
    }
  }

  return NextResponse.json({ ok: true })
}

async function getCafeSlug(cafeId: string) {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return null
  }

  const { data } = await supabase
    .from("cafes")
    .select("slug")
    .eq("id", cafeId)
    .maybeSingle()

  return data?.slug ?? null
}
