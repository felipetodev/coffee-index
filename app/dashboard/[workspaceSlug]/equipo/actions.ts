"use server"

import { revalidatePath } from "next/cache"
import { auth, clerkClient } from "@clerk/nextjs/server"
import { z } from "zod"

import { isPlatformAdmin } from "@/lib/auth/platform-admin"
import { absoluteUrl } from "@/lib/seo"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

const inviteCollaboratorSchema = z.object({
  workspaceSlug: z.string().trim().min(1),
  emailAddress: z.email(),
})

const removeMemberSchema = z.object({
  workspaceSlug: z.string().trim().min(1),
  userId: z.string().trim().min(1),
})

const cancelInvitationSchema = z.object({
  workspaceSlug: z.string().trim().min(1),
  invitationId: z.string().trim().min(1),
})

export async function inviteWorkspaceCollaboratorAction(formData: FormData) {
  const parsed = inviteCollaboratorSchema.safeParse({
    workspaceSlug: formData.get("workspaceSlug"),
    emailAddress: formData.get("emailAddress"),
  })

  if (!parsed.success) {
    throw new Error("Revisa el email de la invitación.")
  }

  const context = await requireCafeAdmin(parsed.data.workspaceSlug)
  const clerk = await clerkClient()

  await clerk.organizations.createOrganizationInvitation({
    organizationId: context.clerkOrgId,
    ...(context.clerkActorUserId
      ? { inviterUserId: context.clerkActorUserId }
      : {}),
    emailAddress: parsed.data.emailAddress,
    role: "org:cafe_collaborator",
    redirectUrl: absoluteUrl(`/dashboard/${context.workspaceSlug}`),
    publicMetadata: {
      invitedFrom: "workspace-team",
      workspaceSlug: context.workspaceSlug,
    },
  })

  revalidatePath(`/dashboard/${context.workspaceSlug}/equipo`)
}

export async function removeWorkspaceMemberAction(formData: FormData) {
  const parsed = removeMemberSchema.safeParse({
    workspaceSlug: formData.get("workspaceSlug"),
    userId: formData.get("userId"),
  })

  if (!parsed.success) {
    throw new Error("No pudimos identificar el miembro a eliminar.")
  }

  const context = await requireCafeAdmin(parsed.data.workspaceSlug)
  const clerk = await clerkClient()

  await clerk.organizations.deleteOrganizationMembership({
    organizationId: context.clerkOrgId,
    userId: parsed.data.userId,
  })

  await createSupabaseAdminClient()
    ?.from("workspace_memberships")
    .delete()
    .eq("workspace_id", context.workspaceId)
    .eq("clerk_user_id", parsed.data.userId)

  revalidatePath(`/dashboard/${context.workspaceSlug}/equipo`)
  revalidatePath("/dashboard")
}

export async function cancelWorkspaceInvitationAction(formData: FormData) {
  const parsed = cancelInvitationSchema.safeParse({
    workspaceSlug: formData.get("workspaceSlug"),
    invitationId: formData.get("invitationId"),
  })

  if (!parsed.success) {
    throw new Error("No pudimos identificar la invitación.")
  }

  const context = await requireCafeAdmin(parsed.data.workspaceSlug)
  const clerk = await clerkClient()

  await clerk.organizations.revokeOrganizationInvitation({
    organizationId: context.clerkOrgId,
    invitationId: parsed.data.invitationId,
    ...(context.clerkActorUserId
      ? { requestingUserId: context.clerkActorUserId }
      : {}),
  })

  revalidatePath(`/dashboard/${context.workspaceSlug}/equipo`)
}

async function requireCafeAdmin(workspaceSlug: string) {
  const session = await auth()

  if (!session.userId) {
    throw new Error("Debes iniciar sesión para continuar.")
  }

  const platformAdmin = await isPlatformAdmin(session.userId)
  const cafeAdminInActiveOrg =
    session.orgSlug === workspaceSlug &&
    getCurrentOrgRole(session) === "org:cafe_admin"

  if (!platformAdmin && !cafeAdminInActiveOrg) {
    throw new Error(
      "Solo el cafe admin o un admin de plataforma puede administrar este equipo."
    )
  }

  const supabase = createSupabaseAdminClient()

  if (!supabase) {
    throw new Error("Supabase admin no está configurado.")
  }

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, clerk_org_id, slug")
    .eq("slug", workspaceSlug)
    .maybeSingle()

  if (error || !workspace?.clerk_org_id) {
    throw new Error("Workspace no encontrado.")
  }

  return {
    clerkActorUserId: cafeAdminInActiveOrg ? session.userId : undefined,
    workspaceId: workspace.id,
    clerkOrgId: workspace.clerk_org_id,
    workspaceSlug: workspace.slug,
  }
}

function getCurrentOrgRole(session: Awaited<ReturnType<typeof auth>>) {
  return typeof session.orgRole === "string" ? session.orgRole : ""
}
