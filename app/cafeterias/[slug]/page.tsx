import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CafeProfile } from "@/app/cafeterias/[slug]/cafe-profile"
import { CafeProfileVisitTracker } from "@/components/cafe-profile-visit-tracker"
import { toSearchEntry } from "@/lib/cafe-search"
import { getPublicCafeAchievements } from "@/lib/data/achievements"
import {
  getNearbyCafes,
  getPublishedCafeBySlug,
  getPublishedCafes,
} from "@/lib/data/cafes"
import { getActiveEventsForCafe } from "@/lib/data/events"
import { getCafeInstagramPosts } from "@/lib/data/instagram"
import { getViewerCafeState, getVisibleCafeReviews } from "@/lib/data/reviews"
import {
  cafeImageUrl,
  cafePath,
  createCafeBreadcrumbStructuredData,
  createCafeMetaDescription,
  createCafeStructuredData,
  siteConfig,
} from "@/lib/seo"

type CafePageProps = {
  params: Promise<{
    slug: string
  }>
}

export const revalidate = 3600

export async function generateStaticParams() {
  return getPublishedCafes().then((cafes) =>
    cafes.map((cafe) => ({
      slug: cafe.slug,
    }))
  )
}

export async function generateMetadata({
  params,
}: CafePageProps): Promise<Metadata> {
  const { slug } = await params
  const cafe = await getPublishedCafeBySlug(slug)

  if (!cafe) {
    return {
      title: "Cafetería no encontrada",
    }
  }

  const title = `${cafe.name} en ${cafe.commune}`
  const description = createCafeMetaDescription(cafe)
  const image = cafeImageUrl(cafe)

  return {
    title,
    description,
    alternates: {
      canonical: cafePath(cafe),
    },
    openGraph: {
      type: "website",
      url: cafePath(cafe),
      siteName: siteConfig.name,
      title,
      description,
      locale: siteConfig.locale,
      images: [
        {
          url: image,
          alt: `${cafe.name}, cafetería en ${cafe.commune}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: siteConfig.twitterHandle,
      creator: siteConfig.twitterHandle,
      title,
      description,
      images: [image],
    },
  }
}

export default async function CafePage({ params }: CafePageProps) {
  const { slug } = await params
  const cafe = await getPublishedCafeBySlug(slug)

  if (!cafe?.id) {
    notFound()
  }

  const [reviews, viewer, events, achievements, instagramPosts, nearbyCafes] =
    await Promise.all([
      getVisibleCafeReviews(cafe.id),
      getViewerCafeState(cafe.id),
      getActiveEventsForCafe(cafe.id, cafe.workspaceId),
      getPublicCafeAchievements(cafe.id),
      getCafeInstagramPosts(cafe.instagram),
      getNearbyCafes(cafe),
    ])

  return (
    <>
      <CafeProfileVisitTracker cafeId={cafe.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            createCafeStructuredData(cafe),
            createCafeBreadcrumbStructuredData(cafe),
          ]),
        }}
      />
      <CafeProfile
        achievements={achievements}
        cafe={cafe}
        event={events[0] ?? null}
        instagramPosts={instagramPosts}
        // Links between cafes keep the page mounted: start over for each one.
        key={cafe.id}
        nearbyCafes={nearbyCafes}
        plans={toSearchEntry(cafe).plans}
        reviews={reviews}
        serverNow={new Date().toISOString()}
        viewer={viewer}
      />
    </>
  )
}
