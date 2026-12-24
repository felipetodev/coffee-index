import { formatHours } from "@/lib/cafe-hours"
import { slugify } from "@/lib/slug"
import { normalizeSocialHandle } from "@/lib/social-links"

export type KnownCafe = {
  handle: string
  name: string
  slug: string
  photo: string | null
  /** Null when it already has a verified owner. */
  claimHref: string | null
}

export type DayRow = {
  days: string
  isOpen: boolean
  from: string
  to: string
}

export type Draft = {
  name: string
  instagram: string
  addresses: string[]
  commune: string
  /** Whether they typed the commune, or it was read from the address. */
  hasOwnCommune: boolean
  days: DayRow[]
  /** Written by hand; wins over `days`. */
  hoursText: string | null
  /** Default hours don't count until the owner has looked at them. */
  hasHours: boolean
  /** Anything they offer, in their own words. */
  features: string[]
  description: string
}

export const emptyDraft: Draft = {
  name: "",
  instagram: "",
  addresses: [""],
  commune: "",
  hasOwnCommune: false,
  days: [
    { days: "Lunes a viernes", isOpen: true, from: "09:00", to: "19:00" },
    { days: "Sábado", isOpen: true, from: "10:00", to: "18:00" },
    { days: "Domingo", isOpen: false, from: "10:00", to: "18:00" },
  ],
  hoursText: null,
  hasHours: false,
  features: [],
  description: "",
}

export function getHoursText(draft: Draft) {
  return (
    draft.hoursText ?? formatHours(draft.days.filter((row) => row.isOpen))
  ).trim()
}

export function findKnown(instagram: string, known: KnownCafe[]) {
  const handle = normalizeSocialHandle(instagram)
  return handle ? known.find((cafe) => cafe.handle === handle) : undefined
}

export type RequiredField = "name" | "instagram" | "address" | "commune"

/** What still has to be fixed before sending, in the order it's asked. */
export function getProblems(draft: Draft, known: KnownCafe[]) {
  const problems: Partial<Record<RequiredField, string>> = {}
  if (draft.name.trim().length < 2) problems.name = "Escribe el nombre."
  if (!/^[\w.]{2,30}$/.test(normalizeSocialHandle(draft.instagram)))
    problems.instagram = "Escribe el usuario de Instagram, como cafe.nori."
  else if (findKnown(draft.instagram, known))
    problems.instagram = "Ese Instagram ya está en el catálogo."
  if (!draft.addresses.some((address) => address.trim().length >= 5))
    problems.address = "Escribe la calle y el número."
  if (draft.commune.trim().length < 2) problems.commune = "Escribe la comuna."
  return problems
}

export const communes = [
  "Antofagasta",
  "Barrio Italia",
  "Concepción",
  "Estación Central",
  "Huechuraba",
  "Independencia",
  "Iquique",
  "La Florida",
  "La Reina",
  "La Serena",
  "Las Condes",
  "Lo Barnechea",
  "Macul",
  "Maipú",
  "Ñuñoa",
  "Peñalolén",
  "Pichilemu",
  "Providencia",
  "Puerto Varas",
  "Quinta Normal",
  "Recoleta",
  "San Miguel",
  "Santiago Centro",
  "Temuco",
  "Valdivia",
  "Valparaíso",
  "Viña del Mar",
  "Vitacura",
]

/**
 * Only what follows the last comma: streets are often named after a commune
 * ("Av. Recoleta 120").
 */
export function findCommune(address: string) {
  const ending = address.includes(",") ? address.split(",").at(-1)! : ""
  const slug = slugify(ending)
  if (!slug) return null
  if (/^(santiago|stgo)$/.test(slug)) return "Santiago Centro"
  return communes.find((commune) => slugify(commune) === slug) ?? null
}
