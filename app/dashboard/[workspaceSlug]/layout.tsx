import Link from "next/link"
import { auth } from "@clerk/nextjs/server"
import { ArrowUpRightIcon, BadgeCheckIcon } from "lucide-react"
import { redirect } from "next/navigation"

import { getWorkspaceSummary } from "@/app/dashboard/[workspaceSlug]/data"
import { WorkspaceNav } from "@/app/dashboard/[workspaceSlug]/workspace-nav"
import {
  hasWorkspacePermission,
  workspacePermissions,
} from "@/lib/auth/workspace-policy"

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  const { userId } = await auth()
  const canViewWorkspace = await hasWorkspacePermission(
    workspaceSlug,
    workspacePermissions.workspaceView
  )

  if (!userId || !canViewWorkspace) {
    redirect("/dashboard")
  }

  const workspace = await getWorkspaceSummary(workspaceSlug)

  return (
    <main className="min-h-svh bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-5 pb-12 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b">
          <div className="flex items-center justify-between gap-3">
            <h1 className="flex min-w-0 items-center gap-1.5 text-lg font-medium tracking-tight">
              <span className="truncate">
                {workspace?.name ?? workspaceSlug}
              </span>
              {workspace?.isVerified && (
                <BadgeCheckIcon
                  aria-label="Verificado"
                  className="size-5 shrink-0 fill-[#3295F6] text-white"
                  role="img"
                />
              )}
            </h1>
            <Link
              className="flex h-10 shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
              href={`/cafeterias/${workspace?.cafeSlug ?? workspaceSlug}`}
            >
              Ver ficha
              <ArrowUpRightIcon className="size-4" />
            </Link>
          </div>
          <WorkspaceNav workspaceSlug={workspaceSlug} />
        </header>
        {children}
      </div>
    </main>
  )
}
