import "server-only"

import { clerkClient } from "@clerk/nextjs/server"

import { getWorkspaceCapabilities } from "@/lib/auth/workspace-policy"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

export type WorkspaceTeamData = {
  workspace: {
    id: string
    clerkOrgId: string
    slug: string
    name: string
  }
  canManageTeam: boolean
  /** Null when Clerk can't give us the organization's people. */
  team: {
    members: WorkspaceTeamMember[]
    invitations: WorkspaceTeamInvitation[]
  } | null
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
  const capabilities = await getWorkspaceCapabilities(workspace.slug)

  return {
    workspace: {
      id: workspace.id,
      clerkOrgId: workspace.clerk_org_id,
      slug: workspace.slug,
      name: workspace.name,
    },
    canManageTeam: capabilities.canManageTeam,
    team: await getTeam(workspace.clerk_org_id),
  }
}

async function getTeam(
  organizationId: string
): Promise<WorkspaceTeamData["team"]> {
  const clerk = await clerkClient()
  const people = await Promise.all([
    clerk.organizations.getOrganizationMembershipList({
      organizationId,
      limit: 100,
    }),
    clerk.organizations.getOrganizationInvitationList({
      organizationId,
      status: ["pending"],
      limit: 100,
    }),
  ]).catch((error: unknown) => {
    console.error("[equipo] Clerk failed", { organizationId, error })
    return null
  })

  if (!people) {
    return null
  }

  const [{ data: memberships }, { data: invitations }] = people

  return {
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
            membership.role === "org:admin" ? "default" : "secondary",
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
  if (role === "org:admin") {
    return "Admin"
  }

  if (role === "org:member") {
    return "Colaborador"
  }

  return role
}
