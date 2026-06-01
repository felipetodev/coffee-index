import { notFound } from "next/navigation"

import { WorkspaceEventsManager } from "@/app/dashboard/[workspaceSlug]/eventos/workspace-events-manager"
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
  const data = await getWorkspaceEventsData(workspaceSlug)

  if (!data) {
    notFound()
  }

  const capabilities = await getWorkspaceCapabilities(workspaceSlug)

  return (
    <WorkspaceEventsManager
      canDeleteEvents={capabilities.canDeleteEvents}
      canPublishEvents={capabilities.canApproveEvents}
      cafeName={data.cafe.name}
      events={data.events}
      workspaceSlug={data.workspace.slug}
    />
  )
}
