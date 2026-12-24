import { getPublishedCafes } from "@/lib/data/cafes"
import { cafeUrl, createMetaDescription, siteConfig } from "@/lib/seo"

export const revalidate = 3600

export async function GET() {
  const cafes = await getPublishedCafes()
  const lines = [
    `# ${siteConfig.name}`,
    "",
    siteConfig.description,
    "",
    "## Sitio",
    "",
    `- Home: ${siteConfig.url}`,
    `- Sitemap: ${siteConfig.url}/sitemap.xml`,
    "",
    "## Cafeterías publicadas",
    "",
    ...cafes.map(
      (cafe) =>
        `- ${cafe.name} (${cafe.commune}): ${cafeUrl(cafe)}${cafe.description && ` — ${createMetaDescription(cafe.description, 120)}`}`
    ),
    "",
  ].join("\n")

  return new Response(lines, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  })
}
