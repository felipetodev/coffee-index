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

const roleCapabilities: Record<string, readonly WorkspacePermission[]> = {
  "org:admin": Object.values(workspacePermissions),
  "org:member": [
    workspacePermissions.mediaManage,
    workspacePermissions.eventsCreate,
    workspacePermissions.eventsEdit,
    workspacePermissions.commentsReplyAsLocal,
    workspacePermissions.workspaceView,
  ],
}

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
    !(await hasWorkspaceCapability({
      userId: session.userId,
      workspaceSlug,
      permission,
      orgSlug: session.orgSlug,
      orgRole: session.orgRole,
      hasLegacyPermission: session.has({ permission }),
    }))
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

  return hasWorkspaceCapability({
    userId: session.userId,
    workspaceSlug,
    permission,
    orgSlug: session.orgSlug,
    orgRole: session.orgRole,
    hasLegacyPermission: session.has({ permission }),
  })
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
  const hasOrgPermission = async (permission: WorkspacePermission) =>
    platformAdmin ||
    (await hasWorkspaceCapability({
      userId: session.userId,
      workspaceSlug,
      permission,
      orgSlug: session.orgSlug,
      orgRole: session.orgRole,
      hasLegacyPermission: session.has({ permission }),
    }))

  return {
    canManageMedia: await hasOrgPermission(workspacePermissions.mediaManage),
    canEditProfile: await hasOrgPermission(workspacePermissions.profileEdit),
    canCreateEvents: await hasOrgPermission(workspacePermissions.eventsCreate),
    canEditEvents: await hasOrgPermission(workspacePermissions.eventsEdit),
    canApproveEvents: await hasOrgPermission(
      workspacePermissions.eventsApprove
    ),
    canDeleteEvents: await hasOrgPermission(workspacePermissions.eventsDelete),
    canReplyAsLocal: await hasOrgPermission(
      workspacePermissions.commentsReplyAsLocal
    ),
    canModerateComments: await hasOrgPermission(
      workspacePermissions.commentsModerate
    ),
    canManageTeam: await hasOrgPermission(workspacePermissions.membersManage),
    canViewWorkspace: await hasOrgPermission(
      workspacePermissions.workspaceView
    ),
  }
}

async function hasWorkspaceCapability({
  userId,
  workspaceSlug,
  permission,
  orgSlug,
  orgRole,
  hasLegacyPermission,
}: {
  userId: string
  workspaceSlug: string
  permission: WorkspacePermission
  orgSlug: string | null | undefined
  orgRole: string | null | undefined
  hasLegacyPermission: boolean
}) {
  if (orgSlug !== workspaceSlug) {
    return false
  }

  if (hasLegacyPermission || roleCan(orgRole, permission)) {
    return true
  }

  if (orgRole) {
    return false
  }

  return hasSyncedWorkspaceRole({ userId, workspaceSlug, permission })
}

async function hasSyncedWorkspaceRole({
  userId,
  workspaceSlug,
  permission,
}: {
  userId: string
  workspaceSlug: string
  permission: WorkspacePermission
}) {
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return false
  }

  const { data, error } = await supabase
    .from("workspace_memberships")
    .select("role, workspaces!inner(slug)")
    .eq("clerk_user_id", userId)
    .eq("workspaces.slug", workspaceSlug)
    .maybeSingle()

  if (error || !data) {
    return false
  }

  return roleCan(data.role, permission)
}

function roleCan(
  role: string | null | undefined,
  permission: WorkspacePermission
) {
  if (!role) {
    return false
  }

  return roleCapabilities[role]?.includes(permission) ?? false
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
