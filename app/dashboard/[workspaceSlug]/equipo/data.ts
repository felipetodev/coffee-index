import "server-only"

import { auth, clerkClient } from "@clerk/nextjs/server"

import { isPlatformAdmin } from "@/lib/auth/platform-admin"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

export type WorkspaceTeamData = {
  workspace: {
    id: string
    clerkOrgId: string
    slug: string
    name: string
  }
  canManageTeam: boolean
  members: WorkspaceTeamMember[]
  invitations: WorkspaceTeamInvitation[]
}

export type WorkspaceTeamMember = {
  id: string
  userId: string
  role: string
  roleLabel: string
  roleBadgeVariant: "default" | "secondary" | "outline"
  name: string
  identifier: string
  imageUrl: string
}

export type WorkspaceTeamInvitation = {
  id: string
  emailAddress: string
  role: string
  roleLabel: string
  status: string
}

type WorkspaceRow = {
  id: string
  clerk_org_id: string | null
  slug: string
  name: string
}

export async function getWorkspaceTeamData(
  workspaceSlug: string
): Promise<WorkspaceTeamData | null> {
  const session = await auth()
  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    return null
  }

  const { data, error } = await supabase
    .from("workspaces")
    .select("id, clerk_org_id, slug, name")
    .eq("slug", workspaceSlug)
    .maybeSingle()

  if (error || !data?.clerk_org_id) {
    return null
  }

  const workspace = data as WorkspaceRow & { clerk_org_id: string }
  const clerk = await clerkClient()
  const [{ data: memberships }, { data: invitations }] = await Promise.all([
    clerk.organizations.getOrganizationMembershipList({
      organizationId: workspace.clerk_org_id,
      limit: 100,
    }),
    clerk.organizations.getOrganizationInvitationList({
      organizationId: workspace.clerk_org_id,
      status: ["pending"],
      limit: 100,
    }),
  ])

  return {
    workspace: {
      id: workspace.id,
      clerkOrgId: workspace.clerk_org_id,
      slug: workspace.slug,
      name: workspace.name,
    },
    canManageTeam:
      (await isPlatformAdmin(session.userId)) ||
      (session.orgSlug === workspace.slug &&
        getCurrentOrgRole(session) === "org:cafe_admin"),
    members: memberships.flatMap((membership) => {
      const publicUserData = membership.publicUserData

      if (!publicUserData?.userId) {
        return []
      }

      const name = [publicUserData.firstName, publicUserData.lastName]
        .filter(Boolean)
        .join(" ")

      return [
        {
          id: membership.id,
          userId: publicUserData.userId,
          role: membership.role,
          roleLabel: roleLabel(membership.role),
          roleBadgeVariant:
            membership.role === "org:cafe_admin" ? "default" : "secondary",
          name: name || publicUserData.identifier || publicUserData.userId,
          identifier: publicUserData.identifier || publicUserData.userId,
          imageUrl: publicUserData.imageUrl,
        },
      ]
    }),
    invitations: invitations.map((invitation) => ({
      id: invitation.id,
      emailAddress: invitation.emailAddress,
      role: invitation.role,
      roleLabel: roleLabel(invitation.role),
      status: invitation.status ?? "pending",
    })),
  }
}

function roleLabel(role: string) {
  if (role === "org:cafe_admin") {
    return "Cafe admin"
  }

  if (role === "org:cafe_collaborator") {
    return "Colaborador"
  }

  if (role === "org:admin") {
    return "Admin"
  }

  return role
}

function getCurrentOrgRole(session: Awaited<ReturnType<typeof auth>>) {
  return typeof session.orgRole === "string" ? session.orgRole : ""
}
