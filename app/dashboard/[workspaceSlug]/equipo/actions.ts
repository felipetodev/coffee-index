"use server"

import { revalidatePath } from "next/cache"
import { clerkClient } from "@clerk/nextjs/server"
import { z } from "zod"

import {
  requireWorkspacePermission,
  workspacePermissions,
} from "@/lib/auth/workspace-policy"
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
  })

  revalidatePath(`/dashboard/${context.workspaceSlug}/equipo`)
}

async function requireCafeAdmin(workspaceSlug: string) {
  await requireWorkspacePermission({
    workspaceSlug,
    permission: workspacePermissions.membersManage,
    unauthorizedMessage:
      "Solo usuarios con permisos de equipo o un admin de plataforma pueden administrar este equipo.",
  })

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
    workspaceId: workspace.id,
    clerkOrgId: workspace.clerk_org_id,
    workspaceSlug: workspace.slug,
  }
}
