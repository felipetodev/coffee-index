import { notFound } from "next/navigation"

import { WorkspaceEventsManager } from "@/app/dashboard/[workspaceSlug]/eventos/workspace-events-manager"
import { getWorkspaceProfileData } from "@/app/dashboard/[workspaceSlug]/perfil/data"
import { getWorkspaceCapabilities } from "@/lib/auth/workspace-policy"
import { getWorkspaceEventsData } from "@/lib/data/events"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function WorkspaceEventsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  const [data, profile, capabilities] = await Promise.all([
    getWorkspaceEventsData(workspaceSlug),
    getWorkspaceProfileData(workspaceSlug),
    getWorkspaceCapabilities(workspaceSlug),
  ])

  if (!data) {
    notFound()
  }

  return (
    <WorkspaceEventsManager
      addresses={profile?.cafe.addresses ?? []}
      cafeName={data.cafe.name}
      canCreateEvents={capabilities.canCreateEvents}
      canDeleteEvents={capabilities.canDeleteEvents}
      canEditEvents={capabilities.canEditEvents}
      canPublishEvents={capabilities.canApproveEvents}
      events={data.events}
      workspaceSlug={data.workspace.slug}
    />
  )
}
