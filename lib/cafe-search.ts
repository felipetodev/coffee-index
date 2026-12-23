import { cafePlans, type CafePlanId } from "@/lib/cafe-plans"
import type { CafeViewModel } from "@/lib/types"

export type CafeFilters = {
  query: string
  plans: CafePlanId[]
  zones: string[]
}

export type CafeSearchEntry = {
  cafe: CafeViewModel
  zone: string
  plans: CafePlanId[]
  /** Normalized cafe name. */
  name: string
  /** Everything searchable about the cafe, normalized. */
  haystack: string
}

const stopWords = new Set(
  "a al con cafe cafes cerca de del el en la las los para por un una y".split(
    " "
  )
)

/** Lowercase and without accents: "Ñuñoa" → "nunoa". */
function normalizeText(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
}

/** "brunch en Ñuñoa" → ["brunch", "nunoa"] */
function toSearchTerms(query: string) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean)
  const meaningful = words.filter((word) => !stopWords.has(word))
  return meaningful.length > 0 ? meaningful : words
}

export function toSearchEntry(cafe: CafeViewModel): CafeSearchEntry {
  const text = normalizeText([cafe.description, ...cafe.tags].join(" "))
  const slugs = cafe.features.map((feature) => feature.slug)
  const plans = cafePlans.filter(
    (plan) =>
      plan.slugs.some((slug) => slugs.includes(slug)) || plan.text.test(text)
  )
  // Both spellings are stored for the same commune.
  const zone = cafe.commune === "Santiago" ? "Santiago Centro" : cafe.commune

  return {
    cafe,
    zone,
    plans: plans.map((plan) => plan.id),
    name: normalizeText(cafe.name),
    haystack: normalizeText(
      [
        cafe.name,
        zone,
        cafe.instagram,
        ...cafe.addresses,
        ...cafe.features.map((feature) => feature.label),
        ...plans.flatMap((plan) => [plan.label, plan.phrase]),
        text,
      ].join(" ")
    ),
  }
}

export function matchesFilters(entry: CafeSearchEntry, filters: CafeFilters) {
  return (
    (filters.zones.length === 0 || filters.zones.includes(entry.zone)) &&
    filters.plans.every((plan) => entry.plans.includes(plan)) &&
    toSearchTerms(filters.query).every((term) => entry.haystack.includes(term))
  )
}

export function matchesName(entry: CafeSearchEntry, query: string) {
  const terms = toSearchTerms(query)
  return terms.length > 0 && terms.every((term) => entry.name.includes(term))
}

export function formatCafeCount(total: number) {
  return `${total} ${total === 1 ? "café" : "cafés"}`
}
