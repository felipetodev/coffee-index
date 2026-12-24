"use server"

import { auth, clerkClient } from "@clerk/nextjs/server"

import {
  getCurrentClerkUserId,
  requireCurrentUserId,
  syncCurrentUserProfile,
} from "@/lib/auth/platform-admin"
import { getActiveEventNotifications } from "@/lib/data/events"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * Null when the server sees no session: the browser can still think it's
 * signed in while the session expires or is being renewed.
 */
export async function getEventNotificationsAction() {
  const userId = await getCurrentClerkUserId()

  if (!userId) {
    return null
  }

  await syncCurrentUserProfile(userId)

  return getActiveEventNotifications(userId)
}

export async function markEventNotificationsReadAction(
  notificationIds: string[]
) {
  const userId = await requireCurrentUserId()
  const ids = notificationIds.filter(Boolean)

  if (ids.length === 0) {
    return
  }

  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return
  }

  await supabase
    .from("event_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_clerk_user_id", userId)
    .in("id", ids)
}

export async function rejectOrganizationInvitationAction(input: {
  invitationId: string
  organizationId: string
}) {
  const userId = await requireCurrentUserId()
  const clerk = await clerkClient()

  await clerk.organizations.revokeOrganizationInvitation({
    organizationId: input.organizationId,
    invitationId: input.invitationId,
    requestingUserId: userId,
  })
}

export async function syncAcceptedOrganizationInvitationAction(
  organizationId: string
) {
  const { userId } = await auth()

  if (!userId) {
    throw new Error("Debes iniciar sesión para continuar.")
  }

  const clerk = await clerkClient()
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return
  }

  const [{ data: memberships }, { data: workspace }] = await Promise.all([
    clerk.users.getOrganizationMembershipList({
      userId,
      limit: 100,
    }),
    supabase
      .from("workspaces")
      .select("id, clerk_org_id")
      .eq("clerk_org_id", organizationId)
      .maybeSingle(),
  ])

  const membership = memberships.find(
    (item) => item.organization.id === organizationId
  )

  if (!membership || !workspace) {
    return
  }

  await supabase.from("workspace_memberships").upsert(
    {
      workspace_id: workspace.id,
      clerk_org_id: organizationId,
      clerk_user_id: userId,
      role: membership.role,
    },
    { onConflict: "workspace_id,clerk_user_id" }
  )
}
