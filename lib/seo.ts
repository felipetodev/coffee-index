import { instagramUrl } from "@/lib/social-links"
import type { CafeViewModel } from "@/lib/types"

const META_DESCRIPTION_LENGTH = 155

export const siteConfig = {
  url: "https://coffeeindex.cl",
  name: "The Coffee Index",
  title: "The Coffee Index | Guía de cafeterías en Chile",
  description:
    "Descubre cafeterías de especialidad en Chile: fotos, direcciones, mapas, reseñas y más",
  locale: "es_CL",
  language: "es-CL",
  twitterHandle: "@thecoffeeindex",
  themeColor: "#f8f5ef",
}

export function absoluteUrl(path = "") {
  return new URL(path, siteConfig.url).toString()
}

export function cafePath(cafe: Pick<CafeViewModel, "slug">) {
  return `/cafeterias/${cafe.slug}`
}

export function cafeUrl(cafe: Pick<CafeViewModel, "slug">) {
  return absoluteUrl(cafePath(cafe))
}

export function cafeImageUrl(cafe: Pick<CafeViewModel, "imagePlaceholders">) {
  const image = cafe.imagePlaceholders[0]?.src

  return image ? absoluteUrl(image) : absoluteUrl("/opengraph-image")
}

export function toPlainText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function createMetaDescription(
  value: string,
  maxLength = META_DESCRIPTION_LENGTH
) {
  const text = toPlainText(value)

  if (text.length <= maxLength) {
    return text
  }

  return `${text.slice(0, maxLength).replace(/\s+\S*$/, "")}...`
}

export function createCafeMetaDescription(cafe: CafeViewModel) {
  return createMetaDescription(
    `${cafe.name} en ${cafe.commune}. ${cafe.description}`
  )
}

export function createWebsiteStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    name: siteConfig.name,
    alternateName: "Coffee Index Chile",
    url: siteConfig.url,
    description: siteConfig.description,
    inLanguage: siteConfig.language,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteConfig.url}/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  }
}

export function createOrganizationStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl("/apple-touch-icon.png"),
    sameAs: ["https://instagram.com/coffeeindex.cl"],
  }
}

export function createCafeStructuredData(cafe: CafeViewModel) {
  const images = cafe.imagePlaceholders
    .map((image) => (image.src ? absoluteUrl(image.src) : undefined))
    .filter((image): image is string => Boolean(image))
  const socialLinks = [
    instagramUrl(cafe.instagram),
    ...(cafe.socialLinks ?? [])
      .map((link) => link.url)
      .filter((url): url is string => Boolean(url)),
  ]

  return {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    "@id": `${cafeUrl(cafe)}#cafe`,
    name: cafe.name,
    description: createCafeMetaDescription(cafe),
    url: cafeUrl(cafe),
    address: cafe.addresses.map((address) => ({
      "@type": "PostalAddress",
      streetAddress: address,
      addressLocality: cafe.commune,
      addressCountry: "CL",
    })),
    image: images.length > 0 ? images : [absoluteUrl("/opengraph-image")],
    sameAs: Array.from(new Set(socialLinks)),
    servesCuisine: "Café de especialidad",
    telephone: cafe.contactPhone ?? undefined,
  }
}

export function createCafeBreadcrumbStructuredData(cafe: CafeViewModel) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: siteConfig.name,
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Cafeterías",
        item: `${siteConfig.url}/`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: cafe.name,
        item: cafeUrl(cafe),
      },
    ],
  }
}

export function createCafeItemListStructuredData(cafes: CafeViewModel[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteConfig.url}/#cafes`,
    name: "Cafeterías de especialidad en Santiago de Chile",
    numberOfItems: cafes.length,
    itemListElement: cafes.slice(0, 20).map((cafe, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: cafeUrl(cafe),
      name: cafe.name,
    })),
  }
}
