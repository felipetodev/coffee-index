import type { Metadata } from "next"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

import type { KnownCafe } from "@/app/anade-tu-local/cafe-draft"
import { NewCafe } from "@/app/anade-tu-local/new-cafe"
import { canUserAddLocal } from "@/lib/auth/platform-admin"
import { isVerifiedCafe } from "@/lib/cafe-order"
import { getPublishedCafes } from "@/lib/data/cafes"
import { hasClerkEnv, hasSupabaseAdminEnv } from "@/lib/env"
import { normalizeSocialHandle } from "@/lib/social-links"

export const metadata: Metadata = {
  title: "Añade tu local",
  description:
    "Suma tu cafetería a The Coffee Index: escribe directamente sobre la página que van a ver tus clientes.",
  alternates: {
    canonical: "/anade-tu-local",
  },
}

export default async function AddCafePage() {
  if (!hasClerkEnv() || !hasSupabaseAdminEnv()) {
    return (
      <main className="grid min-h-svh place-items-center p-6 text-center text-muted-foreground">
        Configura Clerk y Supabase para habilitar el envío de locales.
      </main>
    )
  }

  const { userId } = await auth()

  if (userId && !(await canUserAddLocal(userId))) {
    redirect("/")
  }

  const known: KnownCafe[] = (await getPublishedCafes()).map((cafe) => ({
    handle: normalizeSocialHandle(cafe.instagram),
    name: cafe.name,
    slug: cafe.slug,
    photo: cafe.imagePlaceholders.find((image) => image.src)?.src ?? null,
    claimHref:
      !isVerifiedCafe(cafe) && cafe.workspaceId
        ? `/claim/${cafe.workspaceId}`
        : null,
  }))

  return <NewCafe known={known} />
}
