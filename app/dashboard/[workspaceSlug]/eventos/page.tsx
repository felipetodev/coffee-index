import { notFound } from "next/navigation"
import { auth } from "@clerk/nextjs/server"

import { WorkspaceEventsManager } from "@/app/dashboard/[workspaceSlug]/eventos/workspace-events-manager"
import { isPlatformAdmin } from "@/lib/auth/platform-admin"
import { canManageWorkspaceEventRole } from "@/lib/auth/workspace-roles"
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

  const session = await auth()
  const canPublishEvents =
    Boolean(session.userId && (await isPlatformAdmin(session.userId))) ||
    canManageWorkspaceEventRole(getCurrentOrgRole(session))

  return (
    <WorkspaceEventsManager
      canDeleteEvents={canPublishEvents}
      canPublishEvents={canPublishEvents}
      cafeName={data.cafe.name}
      events={data.events}
      workspaceSlug={data.workspace.slug}
    />
  )
}

function getCurrentOrgRole(session: Awaited<ReturnType<typeof auth>>) {
  return typeof session.orgRole === "string" ? session.orgRole : ""
}
