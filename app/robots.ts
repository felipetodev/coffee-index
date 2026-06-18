import { siteConfig } from "@/lib/seo"
import type { MetadataRoute } from "next"

const siteUrl = siteConfig.url

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/dashboard/", "/sign-in/", "/sign-up/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
