import { auth } from "@clerk/nextjs/server"
import type { Metadata } from "next"
import { unstable_cache as unstableCache } from "next/cache"

import { CafeCatalog } from "@/components/cafe-catalog"
import { canUserAddLocal } from "@/lib/auth/platform-admin"
import { shuffleVerifiedFirst } from "@/lib/cafe-order"
import { getPublishedCafes } from "@/lib/data/cafes"
import { getViewerFavoriteCafeIds } from "@/lib/data/reviews"
import { createCafeItemListStructuredData, siteConfig } from "@/lib/seo"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const metadata: Metadata = {
  title: siteConfig.title,
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    locale: siteConfig.locale,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "The Coffee Index, guía de cafeterías de especialidad en Chile",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: siteConfig.twitterHandle,
    creator: siteConfig.twitterHandle,
    title: siteConfig.title,
    description: siteConfig.description,
    images: ["/opengraph-image"],
  },
}

const getCachedPublishedCafes = unstableCache(
  getPublishedCafes,
  ["published-cafes"],
  {
    revalidate: 300,
    tags: ["published-cafes"],
  }
)

export default async function Page() {
  const { userId } = await auth()
  const [cafes, canAddLocal, favoriteCafeIds] = await Promise.all([
    getCachedPublishedCafes(),
    canUserAddLocal(userId),
    getViewerFavoriteCafeIds(userId),
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(createCafeItemListStructuredData(cafes)),
        }}
      />
      <CafeCatalog
        cafes={shuffleVerifiedFirst(cafes)}
        canAddLocal={canAddLocal}
        favoriteCafeIds={favoriteCafeIds}
        isSignedIn={Boolean(userId)}
      />
    </>
  )
}
