import { notFound } from "next/navigation"

import { getWorkspacePhotosData } from "@/app/dashboard/[workspaceSlug]/fotos/data"
import { CafeProfileManager } from "@/app/dashboard/[workspaceSlug]/perfil/cafe-profile-manager"
import { getWorkspaceCapabilities } from "@/lib/auth/workspace-policy"
import { getWorkspaceProfileData } from "./data"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function WorkspaceProfilePage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  const [data, media, capabilities] = await Promise.all([
    getWorkspaceProfileData(workspaceSlug),
    getWorkspacePhotosData(workspaceSlug),
    getWorkspaceCapabilities(workspaceSlug),
  ])

  if (!data || !media) {
    notFound()
  }

  return (
    <CafeProfileManager
      canEditProfile={capabilities.canEditProfile}
      canManageMedia={capabilities.canManageMedia}
      photos={media.photos}
      profile={data.cafe}
      workspaceSlug={data.workspace.slug}
    />
  )
}
