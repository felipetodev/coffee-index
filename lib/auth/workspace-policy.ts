import "server-only"

import { auth } from "@clerk/nextjs/server"

import { isPlatformAdmin } from "@/lib/auth/platform-admin"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

export const workspacePermissions = {
  profileEdit: "org:cafe_profile:edit",
  mediaManage: "org:cafe_media:manage",
  eventsCreate: "org:cafe_events:create",
  eventsEdit: "org:cafe_events:edit",
  eventsApprove: "org:cafe_events:approve",
  eventsDelete: "org:cafe_events:delete",
  commentsReplyAsLocal: "org:cafe_comments:reply_as_local",
  commentsModerate: "org:cafe_comments:moderate",
  membersManage: "org:cafe_members:manage",
  workspaceView: "org:cafe_workspace:view",
} as const

export type WorkspacePermission =
  (typeof workspacePermissions)[keyof typeof workspacePermissions]

export type WorkspaceAccessContext = {
  workspaceId: string
  workspaceSlug: string
  cafeId: string
  cafeSlug: string
}

type WorkspaceRow = {
  id: string
  slug: string
  cafes: { id: string; slug: string } | { id: string; slug: string }[] | null
}

export async function requireWorkspacePermission({
  workspaceSlug,
  permission,
  unauthorizedMessage,
}: {
  workspaceSlug: string
  permission: WorkspacePermission
  unauthorizedMessage: string
}): Promise<WorkspaceAccessContext> {
  const session = await auth()

  if (!session.userId) {
    throw new Error("Debes iniciar sesión para continuar.")
  }

  const platformAdmin = await isPlatformAdmin(session.userId)

  if (
    !platformAdmin &&
    (session.orgSlug !== workspaceSlug || !session.has({ permission }))
  ) {
    throw new Error(unauthorizedMessage)
  }

  return getWorkspaceAccessContext(workspaceSlug)
}

export async function hasWorkspacePermission(
  workspaceSlug: string,
  permission: WorkspacePermission
) {
  const session = await auth()

  if (!session.userId) {
    return false
  }

  if (await isPlatformAdmin(session.userId)) {
    return true
  }

  return session.orgSlug === workspaceSlug && session.has({ permission })
}

export async function getWorkspaceCapabilities(workspaceSlug: string) {
  const session = await auth()

  if (!session.userId) {
    return {
      canManageMedia: false,
      canEditProfile: false,
      canCreateEvents: false,
      canEditEvents: false,
      canApproveEvents: false,
      canDeleteEvents: false,
      canReplyAsLocal: false,
      canModerateComments: false,
      canManageTeam: false,
      canViewWorkspace: false,
    }
  }

  const platformAdmin = await isPlatformAdmin(session.userId)
  const hasOrgPermission = (permission: WorkspacePermission) =>
    platformAdmin ||
    (session.orgSlug === workspaceSlug && session.has({ permission }))

  return {
    canManageMedia: hasOrgPermission(workspacePermissions.mediaManage),
    canEditProfile: hasOrgPermission(workspacePermissions.profileEdit),
    canCreateEvents: hasOrgPermission(workspacePermissions.eventsCreate),
    canEditEvents: hasOrgPermission(workspacePermissions.eventsEdit),
    canApproveEvents: hasOrgPermission(workspacePermissions.eventsApprove),
    canDeleteEvents: hasOrgPermission(workspacePermissions.eventsDelete),
    canReplyAsLocal: hasOrgPermission(
      workspacePermissions.commentsReplyAsLocal
    ),
    canModerateComments: hasOrgPermission(
      workspacePermissions.commentsModerate
    ),
    canManageTeam: hasOrgPermission(workspacePermissions.membersManage),
    canViewWorkspace: hasOrgPermission(workspacePermissions.workspaceView),
  }
}

async function getWorkspaceAccessContext(
  workspaceSlug: string
): Promise<WorkspaceAccessContext> {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    throw new Error("Supabase admin no está configurado.")
  }

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, slug, cafes(id, slug)")
    .eq("slug", workspaceSlug)
    .maybeSingle()

  if (error || !workspace) {
    throw new Error("Workspace no encontrado.")
  }

  const cafe = firstRelation((workspace as WorkspaceRow).cafes)

  if (!cafe) {
    throw new Error("Este workspace todavía no tiene un local asociado.")
  }

  return {
    workspaceId: workspace.id,
    workspaceSlug: workspace.slug,
    cafeId: cafe.id,
    cafeSlug: cafe.slug,
  }
}

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value
}
