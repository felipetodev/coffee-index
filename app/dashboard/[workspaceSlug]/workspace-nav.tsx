"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const workspaceLinks = [
  ["Mi cafetería", "perfil"],
  ["Eventos", "eventos"],
  ["Equipo", "equipo"],
] as const

export function WorkspaceNav({ workspaceSlug }: { workspaceSlug: string }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Panel" className="-mb-px flex gap-6 text-sm font-medium">
      {workspaceLinks.map(([label, segment]) => {
        const href = `/dashboard/${workspaceSlug}/${segment}`
        const isActive = pathname === href

        return (
          <Link
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "border-b-2 pt-1 pb-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              isActive
                ? "border-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            href={href}
            key={segment}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
